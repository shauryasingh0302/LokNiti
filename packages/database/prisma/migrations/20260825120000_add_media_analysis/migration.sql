-- CreateTable
CREATE TABLE "media_analyses" (
    "id" TEXT NOT NULL,
    "media_asset_id" TEXT NOT NULL,
    "provider" VARCHAR(50) NOT NULL,
    "model" VARCHAR(50) NOT NULL,
    "status" VARCHAR(30) NOT NULL,
    "category" VARCHAR(100),
    "severity" VARCHAR(30),
    "confidence" DOUBLE PRECISION,
    "priority_score" INTEGER,
    "authenticity" VARCHAR(50),
    "duplicate_likelihood" DOUBLE PRECISION,
    "failure_reason" VARCHAR(400),
    "raw_result" JSONB NOT NULL DEFAULT '{}',
    "observations" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analyzed_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "media_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_analyses_media_asset_id_key" ON "media_analyses"("media_asset_id");

-- CreateIndex
CREATE INDEX "media_analyses_status_idx" ON "media_analyses"("status");

-- AddForeignKey
ALTER TABLE "media_analyses" ADD CONSTRAINT "media_analyses_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

