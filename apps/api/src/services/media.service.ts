import { createHash, randomUUID } from "node:crypto";
import { basename, extname } from "node:path";
import { parse as parseExif } from "exifr";
import { imageSize } from "image-size";
import { BadRequestError, HttpError, NotFoundError } from "../lib/errors";
import { signMediaToken } from "../lib/mediaSigning";
import { loadFile, saveFile } from "../lib/storage";
import { config } from "../config";
import {
  challengeExists,
  createMediaAsset,
  findMediaByContentHash,
  findMediaById,
  listMediaByChallengeId,
  updateTranscriptionStatus,
  type MediaAssetRecord,
} from "../repositories/media.repository";

// Ported from backend/app/services/media.py.
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "audio/webm",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp4",
  "audio/ogg",
  "application/pdf",
]);

function safeFilename(filename: string | undefined): string {
  const source = basename(filename || "upload.bin");
  const cleaned = source.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+|[.-]+$/g, "");
  return (cleaned || "upload.bin").slice(0, 180);
}

function mediaKind(mimeType: string): string {
  for (const kind of ["image", "video", "audio"]) {
    if (mimeType.startsWith(`${kind}/`)) return kind;
  }
  return "document";
}

async function extractExif(content: Buffer, mimeType: string): Promise<Record<string, unknown>> {
  if (mimeType !== "image/jpeg" && mimeType !== "image/webp") return {};
  try {
    const tags = await parseExif(content);
    return tags ? (tags as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

interface AuthenticityAssessment {
  status: string;
  reason: string | null;
}

async function authenticityAssessment(
  content: Buffer,
  mimeType: string,
  exifData: Record<string, unknown>,
  contentHash: string,
): Promise<AuthenticityAssessment> {
  const known = await findMediaByContentHash(contentHash);
  if (known) {
    return {
      status: "duplicate_evidence",
      reason: `Identical evidence already exists on challenge ${known.challenge_id}`,
    };
  }
  if (mimeType.startsWith("video/")) {
    return { status: "manual_review", reason: "Video requires frame-level authenticity analysis" };
  }
  if (mimeType.startsWith("image/")) {
    try {
      imageSize(content);
    } catch {
      return { status: "suspicious", reason: "Image structure could not be verified" };
    }
    const software = String(exifData["Software"] ?? "").toLowerCase();
    if (["photoshop", "gimp", "lightroom"].some((tool) => software.includes(tool))) {
      return {
        status: "manual_review",
        reason: `EXIF reports editing software: ${exifData["Software"]}`,
      };
    }
    return { status: "basic_checks_passed", reason: null };
  }
  return { status: "basic_checks_passed", reason: null };
}

export interface UploadFileInput {
  buffer: Buffer;
  mimetype: string | undefined;
  originalname: string | undefined;
}

export async function uploadMedia(
  challengeId: string,
  file: UploadFileInput,
): Promise<MediaAssetRecord> {
  const mimeType = (file.mimetype || "application/octet-stream").toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new HttpError(415, "Unsupported file type");
  }
  const content = file.buffer;
  if (!content || content.length === 0) {
    throw new BadRequestError("The uploaded file is empty");
  }
  const maxBytes = config.maxUploadMb * 1024 * 1024;
  if (content.length > maxBytes) {
    throw new HttpError(413, `File exceeds the ${config.maxUploadMb} MB limit`);
  }
  if (!(await challengeExists(challengeId))) {
    throw new NotFoundError("Challenge not found");
  }

  const assetId = randomUUID();
  const filename = safeFilename(file.originalname);
  const storagePath = `${challengeId}/${assetId}-${filename}`;
  await saveFile(storagePath, content);

  const kind = mediaKind(mimeType);
  const contentHash = createHash("sha256").update(content).digest("hex");
  const exifData = await extractExif(content, mimeType);
  const { status: authenticityStatus, reason: reviewReason } = await authenticityAssessment(
    content,
    mimeType,
    exifData,
    contentHash,
  );

  return createMediaAsset(
    {
      id: assetId,
      challengeId,
      storagePath,
      originalFilename: filename,
      mimeType,
      mediaType: kind,
      sizeBytes: content.length,
      contentHash,
      exifData,
      authenticityStatus,
      transcriptionStatus: kind === "audio" ? "awaiting_provider" : "not_requested",
    },
    reviewReason,
  );
}

export async function listMedia(challengeId: string): Promise<MediaAssetRecord[]> {
  if (!(await challengeExists(challengeId))) {
    throw new NotFoundError("Challenge not found");
  }
  return listMediaByChallengeId(challengeId);
}

export interface MediaAccess {
  url: string;
  expires_in: number;
}

export async function createAccessUrl(
  challengeId: string,
  mediaId: string,
): Promise<MediaAccess> {
  const media = await findMediaById(mediaId);
  if (!media || media.challenge_id !== challengeId) {
    throw new NotFoundError("Media asset not found");
  }
  const expiresIn = 300;
  const expiresAt = Date.now() + expiresIn * 1000;
  const token = signMediaToken(mediaId, expiresAt);
  const url = `${config.nextPublicApiUrl}/api/media/${mediaId}/file?expires=${expiresAt}&token=${token}`;
  return { url, expires_in: expiresIn };
}

export interface TranscriptionResult {
  media_id: string;
  status: string;
  transcript: string | null;
  language: string | null;
  message: string | null;
}

export async function requestTranscription(
  challengeId: string,
  mediaId: string,
): Promise<TranscriptionResult> {
  const media = await findMediaById(mediaId);
  if (!media || media.challenge_id !== challengeId) {
    throw new NotFoundError("Media asset not found");
  }
  if (media.media_type !== "audio") {
    throw new BadRequestError("Only audio recordings can be transcribed");
  }
  if (config.transcriptionProvider === "none") {
    const updated = await updateTranscriptionStatus(mediaId, "awaiting_provider");
    return {
      media_id: updated.id,
      status: updated.transcription_status,
      transcript: updated.transcript,
      language: updated.transcript_language,
      message:
        "Audio is stored safely. Configure Bhashini or Whisper credentials to generate text.",
    };
  }
  const updated = await updateTranscriptionStatus(mediaId, "queued");
  return {
    media_id: updated.id,
    status: "queued",
    transcript: updated.transcript,
    language: updated.transcript_language,
    message: "Transcription has been queued.",
  };
}

export interface StoredFile {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}

export async function getMediaFileForDownload(mediaId: string): Promise<StoredFile> {
  const media = await findMediaById(mediaId);
  if (!media) throw new NotFoundError("Media asset not found");
  const buffer = await loadFile(media.storage_path);
  return {
    buffer,
    mimeType: media.mime_type || "application/octet-stream",
    filename: media.original_filename || `${mediaId}${extname(media.storage_path)}`,
  };
}
