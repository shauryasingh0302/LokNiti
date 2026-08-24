import db, { Prisma } from "@repo/database";

// Mirrors backend/app/services/media.py's _to_schema: the API response shape
// (snake_case) is preserved from the source FastAPI backend.
export interface MediaAssetRecord {
  id: string;
  challenge_id: string;
  original_filename: string | null;
  mime_type: string | null;
  media_type: string;
  size_bytes: number;
  content_hash: string | null;
  exif_data: Record<string, unknown>;
  authenticity_status: string;
  transcription_status: string;
  transcript: string | null;
  transcript_language: string | null;
  created_at: Date;
}

// Internal-only: includes storage_path, which is never returned to clients
// directly (access goes through the signed-URL endpoint instead).
export interface MediaAssetInternal extends MediaAssetRecord {
  storage_path: string;
}

type MediaRow = Awaited<ReturnType<typeof db.mediaAsset.findFirstOrThrow>>;

function toMediaAssetRecord(row: MediaRow): MediaAssetRecord {
  return {
    id: row.id,
    challenge_id: row.challengeId,
    original_filename: row.originalFilename,
    mime_type: row.mimeType,
    media_type: row.mediaType,
    size_bytes: row.sizeBytes,
    content_hash: row.contentHash,
    exif_data: (row.exifData as Record<string, unknown> | null) ?? {},
    authenticity_status: row.authenticityStatus,
    transcription_status: row.transcriptionStatus,
    transcript: row.transcript,
    transcript_language: row.transcriptLanguage,
    created_at: row.createdAt,
  };
}

function toMediaAssetInternal(row: MediaRow): MediaAssetInternal {
  return { ...toMediaAssetRecord(row), storage_path: row.storagePath };
}

export async function challengeExists(challengeId: string): Promise<boolean> {
  const row = await db.challenge.findUnique({ where: { id: challengeId }, select: { id: true } });
  return row !== null;
}

export async function findMediaByContentHash(
  contentHash: string,
): Promise<MediaAssetInternal | null> {
  const row = await db.mediaAsset.findFirst({ where: { contentHash } });
  return row ? toMediaAssetInternal(row) : null;
}

export interface CreateMediaAssetParams {
  id: string;
  challengeId: string;
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  mediaType: string;
  sizeBytes: number;
  contentHash: string;
  exifData: Record<string, unknown>;
  authenticityStatus: string;
  transcriptionStatus: string;
}

// Replicates upload_media's post-insert side effect: append the new storage
// path to the challenge's media_urls, and flag the challenge for manual
// review when the authenticity check surfaced a concern.
export async function createMediaAsset(
  params: CreateMediaAssetParams,
  reviewReason: string | null,
): Promise<MediaAssetRecord> {
  const row = await db.$transaction(async (tx) => {
    const created = await tx.mediaAsset.create({
      data: {
        id: params.id,
        challengeId: params.challengeId,
        storagePath: params.storagePath,
        originalFilename: params.originalFilename,
        mimeType: params.mimeType,
        mediaType: params.mediaType,
        sizeBytes: params.sizeBytes,
        contentHash: params.contentHash,
        exifData: params.exifData as Prisma.InputJsonValue,
        authenticityStatus: params.authenticityStatus,
        transcriptionStatus: params.transcriptionStatus,
      },
    });

    const challenge = await tx.challenge.findUniqueOrThrow({ where: { id: params.challengeId } });
    const mediaUrls = [...((challenge.mediaUrls as string[] | null) ?? []), params.storagePath];
    await tx.challenge.update({
      where: { id: params.challengeId },
      data: {
        mediaUrls,
        ...(reviewReason
          ? { needsManualReview: true, reviewStatus: "pending", reviewReason }
          : {}),
      },
    });

    return created;
  });
  return toMediaAssetRecord(row);
}

export async function listMediaByChallengeId(challengeId: string): Promise<MediaAssetRecord[]> {
  const rows = await db.mediaAsset.findMany({
    where: { challengeId },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(toMediaAssetRecord);
}

export async function findMediaById(mediaId: string): Promise<MediaAssetInternal | null> {
  const row = await db.mediaAsset.findUnique({ where: { id: mediaId } });
  return row ? toMediaAssetInternal(row) : null;
}

export async function updateTranscriptionStatus(
  mediaId: string,
  status: string,
): Promise<MediaAssetRecord> {
  const row = await db.mediaAsset.update({
    where: { id: mediaId },
    data: { transcriptionStatus: status },
  });
  return toMediaAssetRecord(row);
}
