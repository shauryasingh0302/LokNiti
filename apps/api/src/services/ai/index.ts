import { config } from "../../config";
import { groqImageAnalysisProvider } from "./groq.provider";
import type { ImageAnalysisProvider } from "./types";

export * from "./types";

// Provider registry. Groq is the only entry today — this indirection exists
// so replacing it later is a one-line change here plus AI_PROVIDER, rather
// than an edit to every call site in the media/challenge flow.
const PROVIDERS: Record<string, ImageAnalysisProvider> = {
  groq: groqImageAnalysisProvider,
};

export function getImageAnalysisProvider(): ImageAnalysisProvider | null {
  return PROVIDERS[config.aiProvider] ?? null;
}
