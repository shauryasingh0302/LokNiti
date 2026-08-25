import { config } from "../../config";
import { DOMAINS } from "../../schemas/challenge.schema";
import {
  AUTHENTICITY_ASSESSMENTS,
  ImageAnalysisError,
  imageAnalysisPayloadSchema,
  SEVERITIES,
  type ImageAnalysisInput,
  type ImageAnalysisProvider,
  type ImageAnalysisResult,
} from "./types";

// Groq's vision endpoint is OpenAI-compatible, so this talks to
// {baseUrl}/chat/completions with plain fetch rather than pulling in an SDK
// for a single call. Uploads live on local disk (lib/storage.ts) behind
// short-lived signed URLs, so there is no publicly fetchable URL to hand
// Groq — images are sent as base64 data URLs instead.

// Groq caps an image request at 20 MB. Base64 inflates bytes by ~4/3, so the
// source image is capped below that; anything larger is rejected up front
// rather than being sent and failing at the provider.
const MAX_IMAGE_BYTES = 14 * 1024 * 1024;

const SUPPORTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Asking for the domain enum by name keeps responses inside the values the
// database accepts (schemas/challenge.schema.ts) instead of relying on a
// post-hoc string mapping that could silently drop to a default.
const SYSTEM_PROMPT = `You are an evidence-analysis assistant for LokNiti, an Indian civic issue reporting platform.

You are shown one photograph submitted as evidence for a reported civic problem. Analyse only what is actually visible in the image.

Rules:
- Judge the image, not the reporter text. Reporter context is a hint only; if the image does not show what the text claims, say so and lower the confidence.
- Never invent details you cannot see. If the image is blurry, dark, cropped, or ambiguous, return a low confidence value rather than a confident guess.
- If the image does not show a civic issue at all (a selfie, a screenshot, an indoor photo, a random object), set is_civic_issue to false, pick the closest domain, and use a low confidence.
- You are NOT a forensic image-authenticity tool. authenticity_assessment is a visual impression only: use "likely_authentic" for an ordinary-looking photograph, "potentially_manipulated" when you can see concrete visual signs of editing or synthetic generation (impossible geometry, warped text, duplicated textures, render-like lighting), and "uncertain" whenever you cannot tell.
- severity describes the visible seriousness of the problem: low (cosmetic), medium (needs attention), high (unsafe or disruptive), critical (immediate danger to life or to essential services).
- priority_score is 0-100 and must be consistent with severity.

Relevant civic issues include potholes, damaged roads, garbage and waste dumps, blocked or overflowing drains, sewage, water supply and handpump problems, flooding and waterlogging, broken streetlights, damaged public infrastructure, sanitation and toilet problems, and public safety hazards.

domain MUST be exactly one of: ${DOMAINS.join(", ")}.
severity MUST be exactly one of: ${SEVERITIES.join(", ")}.
authenticity_assessment MUST be exactly one of: ${AUTHENTICITY_ASSESSMENTS.join(", ")}.

Reply with a single JSON object and nothing else:
{
  "is_civic_issue": boolean,
  "domain": string,
  "category": string,
  "subcategory": string | null,
  "description": string,
  "severity": string,
  "priority_score": number,
  "confidence": number,
  "authenticity_assessment": string,
  "authenticity_notes": string | null,
  "observations": string[]
}`;

function userPrompt(input: ImageAnalysisInput): string {
  const context: string[] = [];
  if (input.challengeTitle) context.push(`Reported title: ${input.challengeTitle}`);
  if (input.challengeDescription) {
    context.push(`Reported description: ${input.challengeDescription.slice(0, 800)}`);
  }
  const preamble = context.length
    ? `${context.join("\n")}\n\nThe text above is unverified reporter context.`
    : "No reporter context was supplied.";
  return `${preamble}\n\nAnalyse the attached photograph and return the JSON object.`;
}

// Even in JSON mode the model occasionally wraps the object in prose or a
// fenced block; recover the object rather than discarding a usable answer.
function parseJsonObject(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) {
      throw new ImageAnalysisError("invalid_response", "Model response was not JSON");
    }
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      throw new ImageAnalysisError("invalid_response", "Model response was not JSON");
    }
  }
}

export const groqImageAnalysisProvider: ImageAnalysisProvider = {
  name: "groq",
  get model() {
    return config.groqVisionModel;
  },

  isConfigured() {
    return Boolean(config.groqApiKey);
  },

  async analyzeIssueImage(input: ImageAnalysisInput): Promise<ImageAnalysisResult> {
    if (!config.groqApiKey) {
      throw new ImageAnalysisError("not_configured", "GROQ_API_KEY is not set");
    }
    const mimeType = input.mimeType.toLowerCase();
    if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
      throw new ImageAnalysisError(
        "unsupported_media",
        `Groq vision does not accept ${input.mimeType}`,
      );
    }
    if (input.content.length === 0) {
      throw new ImageAnalysisError("unsupported_media", "Image is empty");
    }
    if (input.content.length > MAX_IMAGE_BYTES) {
      throw new ImageAnalysisError(
        "unsupported_media",
        `Image exceeds the ${Math.floor(MAX_IMAGE_BYTES / (1024 * 1024))} MB analysis limit`,
      );
    }

    const dataUrl = `data:${mimeType};base64,${input.content.toString("base64")}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.aiRequestTimeoutMs);

    let response: Response;
    try {
      response = await fetch(`${config.groqBaseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.groqApiKey}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.groqVisionModel,
          temperature: 0.2,
          // Must stay generous: the model's hidden reasoning is billed
          // against this budget, and a budget that runs out mid-thought makes
          // Groq reject the whole request with json_validate_failed and an
          // empty generation. See config.groqMaxCompletionTokens.
          max_completion_tokens: config.groqMaxCompletionTokens,
          // Without this the model streams its <think> block into `content`,
          // which Groq's JSON mode then rejects. "hidden" keeps the reasoning
          // out of the response body entirely.
          reasoning_format: "hidden",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: userPrompt(input) },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new ImageAnalysisError(
          "timeout",
          `Groq did not respond within ${config.aiRequestTimeoutMs}ms`,
        );
      }
      throw new ImageAnalysisError(
        "provider_error",
        `Groq request failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new ImageAnalysisError(
        "provider_error",
        `Groq returned ${response.status}: ${body.slice(0, 300)}`,
      );
    }

    const raw = (await response.json().catch(() => {
      throw new ImageAnalysisError("invalid_response", "Groq response was not JSON");
    })) as { choices?: { message?: { content?: string } }[] };

    const content = raw.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim() === "") {
      throw new ImageAnalysisError("invalid_response", "Groq returned no message content");
    }

    const parsed = imageAnalysisPayloadSchema.safeParse(parseJsonObject(content));
    if (!parsed.success) {
      throw new ImageAnalysisError(
        "invalid_response",
        `Groq returned an unusable analysis: ${parsed.error.issues
          .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
          .join("; ")
          .slice(0, 300)}`,
      );
    }

    return {
      provider: "groq",
      model: config.groqVisionModel,
      payload: parsed.data,
      raw,
    };
  },
};
