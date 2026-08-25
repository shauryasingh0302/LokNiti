-- AlterTable
ALTER TABLE "challenges" ADD COLUMN     "reporter_id" TEXT;

-- CreateIndex
CREATE INDEX "challenges_reporter_id_idx" ON "challenges"("reporter_id");

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

