import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import db from "@repo/database";
import { app } from "../../app";
import { config } from "../../config";
import { createTestUser } from "../helpers/auth";

// Exercises the Groq image-analysis path end to end through the real upload
// endpoint, with global fetch stubbed so the suite never calls Groq itself.
// The request the provider builds is asserted directly, so a change to the
// wire format (model, JSON mode, data URL) fails here.

// Smallest valid JPEG that image-size can parse, so the upload takes the
// normal "basic_checks_passed" path rather than being flagged as malformed.
const TINY_JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a" +
    "HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAA" +
    "AAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
  "base64",
);

const VALID_PAYLOAD = {
  is_civic_issue: true,
  domain: "urban_infrastructure",
  category: "Road Infrastructure",
  subcategory: "Pothole",
  description: "A large pothole in the middle of a paved road.",
  severity: "high",
  priority_score: 82,
  confidence: 0.94,
  authenticity_assessment: "likely_authentic",
  authenticity_notes: null,
  observations: ["Damaged road surface", "Large pothole", "Potential traffic hazard"],
};

function groqResponse(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      id: "chatcmpl-test",
      model: config.groqVisionModel,
      choices: [{ message: { content: JSON.stringify(payload) } }],
    }),
    text: async () => "",
  } as unknown as Response;
}

function groqRawResponse(content: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] }),
    text: async () => "",
  } as unknown as Response;
}

describe("Groq media image analysis", () => {
  let challengeId: string;
  const originalKey = config.groqApiKey;
  const originalProvider = config.aiProvider;

  beforeEach(async () => {
    await db.mediaAnalysis.deleteMany();
    await db.mediaAsset.deleteMany();
    await db.challenge.deleteMany();

    config.groqApiKey = "test-groq-key";
    config.aiProvider = originalProvider;

    const challenge = await db.challenge.create({
      data: {
        reference: "CHAL-AI1",
        title: "Broken road near the school",
        description: "There is a deep pothole on the main road outside the school gate.",
        domain: "urban_infrastructure",
        district: "West District",
        locality: "Sector 9",
        status: "received",
        priorityScore: 50,
        confidence: 0.6,
      },
    });
    challengeId = challenge.id;
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    config.groqApiKey = originalKey;
    config.aiProvider = originalProvider;
    await db.mediaAnalysis.deleteMany();
    await db.mediaAsset.deleteMany();
    await db.challenge.deleteMany();
  });

  function upload(filename = "pothole.jpg", buffer: Buffer = TINY_JPEG, contentType?: string) {
    return request(app)
      .post(`/api/challenges/${challengeId}/media`)
      .attach("file", buffer, { filename, contentType });
  }

  it("analyses an uploaded photo and returns the assessment with the asset", async () => {
    const fetchMock = vi.fn().mockResolvedValue(groqResponse(VALID_PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    const response = await upload();

    expect(response.status).toBe(201);
    expect(response.body.analysis).toMatchObject({
      provider: "groq",
      model: config.groqVisionModel,
      status: "completed",
      category: "urban_infrastructure",
      severity: "high",
      confidence: 0.94,
      authenticity: "likely_authentic",
      is_civic_issue: true,
    });
    expect(response.body.analysis.observations).toContain("Large pothole");
    // raw_result is reviewer-only; the upload response is what the reporter sees.
    expect(response.body.analysis.raw_result).toBeUndefined();

    // Sent to Groq's OpenAI-compatible endpoint, as JSON mode, with the image
    // inlined as a base64 data URL (local storage exposes no public URL).
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`${config.groqBaseUrl}/chat/completions`);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-groq-key");
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe(config.groqVisionModel);
    expect(body.response_format).toEqual({ type: "json_object" });
    const imagePart = body.messages[1].content.find(
      (part: { type: string }) => part.type === "image_url",
    );
    expect(imagePart.image_url.url.startsWith("data:image/jpeg;base64,")).toBe(true);
  });

  it("persists the analysis and returns it from the media list endpoint", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqResponse(VALID_PAYLOAD)));
    const uploaded = await upload();
    expect(uploaded.status).toBe(201);

    const stored = await db.mediaAnalysis.findUnique({
      where: { mediaAssetId: uploaded.body.id },
    });
    expect(stored).not.toBeNull();
    expect(stored!.status).toBe("completed");
    expect(stored!.category).toBe("urban_infrastructure");
    expect(stored!.priorityScore).toBe(82);
    expect(stored!.failureReason).toBeNull();

    const listed = await request(app).get(`/api/challenges/${challengeId}/media`);
    expect(listed.status).toBe(200);
    expect(listed.body[0].analysis.status).toBe("completed");
    expect(listed.body[0].analysis.summary).toBe(VALID_PAYLOAD.description);
    // Anonymous caller is not a reviewer, so no provider response is exposed.
    expect(listed.body[0].analysis.raw_result).toBeUndefined();
  });

  it("feeds visible severity into the existing priority score without replacing it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqResponse(VALID_PAYLOAD)));
    await upload();

    const challenge = await db.challenge.findUniqueOrThrow({ where: { id: challengeId } });
    // 50 (text-derived, from challenges.service.ts) + 8 for "high".
    expect(challenge.priorityScore).toBe(58);
  });

  it("flags the report for manual review when the photo is not a civic issue", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        groqResponse({
          ...VALID_PAYLOAD,
          is_civic_issue: false,
          severity: "low",
          confidence: 0.88,
          observations: ["Indoor selfie", "No civic infrastructure visible"],
        }),
      ),
    );
    const response = await upload();
    expect(response.status).toBe(201);
    expect(response.body.analysis.is_civic_issue).toBe(false);

    const challenge = await db.challenge.findUniqueOrThrow({ where: { id: challengeId } });
    expect(challenge.needsManualReview).toBe(true);
    expect(challenge.reviewStatus).toBe("pending");
    expect(challenge.reviewReason).toContain("does not appear to show a civic issue");
    // A non-issue must not raise priority.
    expect(challenge.priorityScore).toBe(50);
  });

  it("flags the report when the photo looks potentially manipulated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        groqResponse({
          ...VALID_PAYLOAD,
          authenticity_assessment: "potentially_manipulated",
          authenticity_notes: "Warped text on the signboard",
        }),
      ),
    );
    const response = await upload();
    expect(response.body.analysis.authenticity).toBe("potentially_manipulated");

    const challenge = await db.challenge.findUniqueOrThrow({ where: { id: challengeId } });
    expect(challenge.needsManualReview).toBe(true);
    expect(challenge.reviewReason).toContain("possible manipulation");
  });

  it("does not let a low-confidence reading move priority or flag the report", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        groqResponse({
          ...VALID_PAYLOAD,
          severity: "critical",
          confidence: 0.21,
          is_civic_issue: false,
          description: "The image is too dark to identify anything.",
          observations: ["Image is very dark"],
        }),
      ),
    );
    const response = await upload();
    expect(response.status).toBe(201);
    expect(response.body.analysis.confidence).toBe(0.21);

    const challenge = await db.challenge.findUniqueOrThrow({ where: { id: challengeId } });
    expect(challenge.priorityScore).toBe(50);
    expect(challenge.needsManualReview).toBe(false);
  });

  it("stores a failed analysis instead of failing the upload when GROQ_API_KEY is missing", async () => {
    config.groqApiKey = "";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await upload();

    expect(response.status).toBe(201);
    expect(response.body.analysis).toMatchObject({
      status: "failed",
      failure_reason: "not_configured",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("records provider_error when Groq returns an HTTP error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({}),
        text: async () => "service unavailable",
      } as unknown as Response),
    );

    const response = await upload();
    expect(response.status).toBe(201);
    expect(response.body.analysis).toMatchObject({
      status: "failed",
      failure_reason: "provider_error",
    });
    expect(response.body.analysis.category).toBeNull();
    expect(response.body.analysis.confidence).toBeNull();
  });

  it("records timeout when the request is aborted", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" })),
    );

    const response = await upload();
    expect(response.body.analysis).toMatchObject({
      status: "failed",
      failure_reason: "timeout",
    });
  });

  it("rejects a non-JSON model response rather than inventing a result", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqRawResponse("I cannot help with that.")));

    const response = await upload();
    expect(response.body.analysis).toMatchObject({
      status: "failed",
      failure_reason: "invalid_response",
    });
  });

  it("rejects a response carrying a category the database would not accept", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        groqResponse({ ...VALID_PAYLOAD, domain: "Road Infrastructure", confidence: 3 }),
      ),
    );

    const response = await upload();
    expect(response.body.analysis).toMatchObject({
      status: "failed",
      failure_reason: "invalid_response",
    });
  });

  it("recovers a JSON object wrapped in prose", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          groqRawResponse("```json\n" + JSON.stringify(VALID_PAYLOAD) + "\n```"),
        ),
    );

    const response = await upload();
    expect(response.body.analysis.status).toBe("completed");
    expect(response.body.analysis.category).toBe("urban_infrastructure");
  });

  it("skips non-image evidence instead of sending it to the vision model", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await upload("note.pdf", Buffer.from("%PDF-1.4 test"), "application/pdf");

    expect(response.status).toBe(201);
    expect(response.body.analysis).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("re-runs a failed analysis through the analyze endpoint", async () => {
    // Created before fetch is stubbed: sign-up must not see the Groq stub.
    const reviewer = await createTestUser("government");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({}),
        text: async () => "boom",
      } as unknown as Response),
    );
    const uploaded = await upload();
    expect(uploaded.body.analysis.status).toBe("failed");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqResponse(VALID_PAYLOAD)));
    const retried = await request(app)
      .post(`/api/challenges/${challengeId}/media/${uploaded.body.id}/analyze`)
      .set("Cookie", reviewer.cookie);

    expect(retried.status).toBe(200);
    expect(retried.body.status).toBe("completed");
    expect(retried.body.category).toBe("urban_infrastructure");
    // Reviewer roles get the untouched provider response.
    expect(retried.body.raw_result).toBeDefined();

    // Upsert, not insert: one analysis row per asset.
    const rows = await db.mediaAnalysis.findMany({
      where: { mediaAssetId: uploaded.body.id },
    });
    expect(rows).toHaveLength(1);
  });

  it("refuses the analyze endpoint for anonymous callers", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqResponse(VALID_PAYLOAD)));
    const uploaded = await upload();

    const response = await request(app).post(
      `/api/challenges/${challengeId}/media/${uploaded.body.id}/analyze`,
    );
    expect([401, 403]).toContain(response.status);
  });
});
