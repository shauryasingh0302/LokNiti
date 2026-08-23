/*
  Warnings:

  - You are about to drop the `artifacts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `comments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `projects` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `vector_embeddings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `versions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workspace_members` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `workspaces` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "artifacts" DROP CONSTRAINT "artifacts_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "artifacts" DROP CONSTRAINT "artifacts_parentArtifactId_fkey";

-- DropForeignKey
ALTER TABLE "artifacts" DROP CONSTRAINT "artifacts_projectId_fkey";

-- DropForeignKey
ALTER TABLE "artifacts" DROP CONSTRAINT "artifacts_updatedBy_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_artifactId_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_parentCommentId_fkey";

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_userId_fkey";

-- DropForeignKey
ALTER TABLE "projects" DROP CONSTRAINT "projects_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "projects" DROP CONSTRAINT "projects_updatedBy_fkey";

-- DropForeignKey
ALTER TABLE "projects" DROP CONSTRAINT "projects_workspaceId_fkey";

-- DropForeignKey
ALTER TABLE "vector_embeddings" DROP CONSTRAINT "vector_embeddings_artifactId_fkey";

-- DropForeignKey
ALTER TABLE "vector_embeddings" DROP CONSTRAINT "vector_embeddings_projectId_fkey";

-- DropForeignKey
ALTER TABLE "versions" DROP CONSTRAINT "versions_artifactId_fkey";

-- DropForeignKey
ALTER TABLE "versions" DROP CONSTRAINT "versions_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "workspace_members" DROP CONSTRAINT "workspace_members_userId_fkey";

-- DropForeignKey
ALTER TABLE "workspace_members" DROP CONSTRAINT "workspace_members_workspaceId_fkey";

-- DropForeignKey
ALTER TABLE "workspaces" DROP CONSTRAINT "workspaces_ownerId_fkey";

-- DropTable
DROP TABLE "artifacts";

-- DropTable
DROP TABLE "comments";

-- DropTable
DROP TABLE "projects";

-- DropTable
DROP TABLE "vector_embeddings";

-- DropTable
DROP TABLE "versions";

-- DropTable
DROP TABLE "workspace_members";

-- DropTable
DROP TABLE "workspaces";

-- DropEnum
DROP TYPE "ArtifactType";

-- DropEnum
DROP TYPE "IndexStatus";

-- DropEnum
DROP TYPE "WorkspaceRole";
