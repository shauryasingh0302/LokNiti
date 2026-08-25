-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "passwordHash" TEXT,
    "role" TEXT NOT NULL DEFAULT 'citizen',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMPTZ(3),
    "district" VARCHAR(80),
    "institution" VARCHAR(180),
    "phone" VARCHAR(20),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(3),
    "refreshTokenExpiresAt" TIMESTAMPTZ(3),
    "scope" TEXT,
    "idToken" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'email_verification',
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenges" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(24) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "language" VARCHAR(20) NOT NULL DEFAULT 'hi',
    "reporter_name" VARCHAR(100),
    "reporter_phone" VARCHAR(20),
    "district" VARCHAR(80) NOT NULL,
    "locality" VARCHAR(120) NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "media_urls" JSONB NOT NULL DEFAULT '[]',
    "status" VARCHAR(30) NOT NULL,
    "domain" VARCHAR(50) NOT NULL,
    "priority_score" INTEGER NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "duplicate_of" TEXT,
    "needs_manual_review" BOOLEAN NOT NULL DEFAULT false,
    "review_reason" TEXT,
    "review_status" VARCHAR(30) NOT NULL DEFAULT 'not_required',
    "review_notes" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "media_type" VARCHAR(30) NOT NULL,
    "content_hash" VARCHAR(128),
    "exif_data" JSONB NOT NULL DEFAULT '{}',
    "authenticity_status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "original_filename" VARCHAR(255),
    "mime_type" VARCHAR(120),
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "transcription_status" VARCHAR(40) NOT NULL DEFAULT 'not_requested',
    "transcript" TEXT,
    "transcript_language" VARCHAR(20),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "institution" VARCHAR(180) NOT NULL,
    "faculty_lead" VARCHAR(120) NOT NULL,
    "student_team" JSONB NOT NULL DEFAULT '[]',
    "academic_credits" INTEGER NOT NULL,
    "requested_budget" INTEGER NOT NULL DEFAULT 0,
    "stage" VARCHAR(30) NOT NULL,
    "mentorship_hours" INTEGER NOT NULL DEFAULT 0,
    "deployment_verified" BOOLEAN NOT NULL DEFAULT false,
    "faculty_owner_id" TEXT,
    "problem_statement" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_tasks" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "description" TEXT,
    "assignee" VARCHAR(180),
    "status" VARCHAR(30) NOT NULL DEFAULT 'todo',
    "due_date" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_credit_records" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "student_name" VARCHAR(120) NOT NULL,
    "student_identifier" VARCHAR(120),
    "credits" INTEGER NOT NULL,
    "learning_hours" INTEGER NOT NULL,
    "nep_level" VARCHAR(30) NOT NULL,
    "abc_status" VARCHAR(30) NOT NULL DEFAULT 'mapped',
    "abc_reference" VARCHAR(120),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_credit_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prior_art_searches" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "results" JSONB NOT NULL DEFAULT '[]',
    "provider_status" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "prior_art_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestones" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "tranche_percent" INTEGER NOT NULL,
    "amount_pledged" INTEGER NOT NULL DEFAULT 0,
    "due_date" DATE,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "payment_reference" VARCHAR(120),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "milestones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industry_contributions" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "partner_name" VARCHAR(180) NOT NULL,
    "contribution_type" VARCHAR(40) NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "mentorship_hours" INTEGER NOT NULL DEFAULT 0,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "industry_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industry_partners" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT,
    "name" VARCHAR(180) NOT NULL,
    "sector" VARCHAR(100) NOT NULL,
    "capabilities" JSONB NOT NULL DEFAULT '[]',
    "contribution_types" JSONB NOT NULL DEFAULT '[]',
    "districts" JSONB NOT NULL DEFAULT '[]',
    "website" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "industry_partners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industry_offers" (
    "id" TEXT NOT NULL,
    "partner_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "offer_type" VARCHAR(40) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "details" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "mentorship_hours" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(30) NOT NULL DEFAULT 'offered',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "industry_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funding_pledges" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "partner_id" TEXT,
    "pledger_name" VARCHAR(180) NOT NULL,
    "pledger_email" VARCHAR(255),
    "amount" INTEGER NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pledged',
    "payment_link_id" VARCHAR(120),
    "payment_link_url" TEXT,
    "paid_amount" INTEGER NOT NULL DEFAULT 0,
    "proof_reference" VARCHAR(180),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "funding_pledges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tranche_releases" (
    "id" TEXT NOT NULL,
    "pledge_id" TEXT NOT NULL,
    "milestone_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'requested',
    "proof_reference" VARCHAR(180),
    "approved_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tranche_releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_scheme_matches" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "scheme_code" VARCHAR(80) NOT NULL,
    "scheme_name" VARCHAR(240) NOT NULL,
    "ministry" VARCHAR(180) NOT NULL,
    "match_score" INTEGER NOT NULL,
    "rationale" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_scheme_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deployment_verifications" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "validator_name" VARCHAR(120) NOT NULL,
    "validator_role" VARCHAR(80) NOT NULL,
    "photo_url" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "otp_verified" BOOLEAN NOT NULL DEFAULT false,
    "media_asset_id" TEXT,
    "distance_from_challenge_km" DOUBLE PRECISION,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "deployment_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_otps" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "requested_by" TEXT NOT NULL,
    "code_hash" VARCHAR(128) NOT NULL,
    "salt" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumed" BOOLEAN NOT NULL DEFAULT false,
    "delivery_status" VARCHAR(40) NOT NULL DEFAULT 'local_delivery',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_otps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "channel" VARCHAR(20) NOT NULL,
    "event_type" VARCHAR(60) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "body" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "delivery_status" VARCHAR(40) NOT NULL DEFAULT 'in_app',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incubation_packages" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "venture_name" VARCHAR(180) NOT NULL,
    "executive_summary" TEXT NOT NULL,
    "readiness_level" INTEGER NOT NULL,
    "intellectual_property_status" VARCHAR(80) NOT NULL,
    "funding_required" INTEGER NOT NULL DEFAULT 0,
    "target_incubator" VARCHAR(180),
    "status" VARCHAR(40) NOT NULL DEFAULT 'draft',
    "submitted_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "incubation_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_messages" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "sender_id" TEXT,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "project_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL,
    "entity_type" VARCHAR(40) NOT NULL,
    "entity_id" TEXT NOT NULL,
    "event_type" VARCHAR(60) NOT NULL,
    "actor_id" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "users_district_idx" ON "users"("district");

-- CreateIndex
CREATE INDEX "users_institution_idx" ON "users"("institution");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "accounts_issuer_accountId_idx" ON "accounts"("issuer", "accountId");

-- CreateIndex
CREATE INDEX "accounts_userId_idx" ON "accounts"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_providerId_accountId_key" ON "accounts"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- CreateIndex
CREATE INDEX "verifications_type_idx" ON "verifications"("type");

-- CreateIndex
CREATE INDEX "verifications_expiresAt_idx" ON "verifications"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "verifications_identifier_type_key" ON "verifications"("identifier", "type");

-- CreateIndex
CREATE UNIQUE INDEX "challenges_reference_key" ON "challenges"("reference");

-- CreateIndex
CREATE INDEX "challenges_district_idx" ON "challenges"("district");

-- CreateIndex
CREATE INDEX "challenges_locality_idx" ON "challenges"("locality");

-- CreateIndex
CREATE INDEX "challenges_status_idx" ON "challenges"("status");

-- CreateIndex
CREATE INDEX "challenges_domain_idx" ON "challenges"("domain");

-- CreateIndex
CREATE INDEX "challenges_priority_score_idx" ON "challenges"("priority_score");

-- CreateIndex
CREATE INDEX "challenges_needs_manual_review_idx" ON "challenges"("needs_manual_review");

-- CreateIndex
CREATE INDEX "challenges_review_status_idx" ON "challenges"("review_status");

-- CreateIndex
CREATE INDEX "media_assets_challenge_id_idx" ON "media_assets"("challenge_id");

-- CreateIndex
CREATE INDEX "media_assets_content_hash_idx" ON "media_assets"("content_hash");

-- CreateIndex
CREATE UNIQUE INDEX "projects_challenge_id_key" ON "projects"("challenge_id");

-- CreateIndex
CREATE INDEX "projects_institution_idx" ON "projects"("institution");

-- CreateIndex
CREATE INDEX "projects_stage_idx" ON "projects"("stage");

-- CreateIndex
CREATE INDEX "projects_deployment_verified_idx" ON "projects"("deployment_verified");

-- CreateIndex
CREATE INDEX "projects_faculty_owner_id_idx" ON "projects"("faculty_owner_id");

-- CreateIndex
CREATE INDEX "project_tasks_project_id_idx" ON "project_tasks"("project_id");

-- CreateIndex
CREATE INDEX "project_tasks_assignee_idx" ON "project_tasks"("assignee");

-- CreateIndex
CREATE INDEX "project_tasks_status_idx" ON "project_tasks"("status");

-- CreateIndex
CREATE UNIQUE INDEX "academic_credit_records_abc_reference_key" ON "academic_credit_records"("abc_reference");

-- CreateIndex
CREATE INDEX "academic_credit_records_project_id_idx" ON "academic_credit_records"("project_id");

-- CreateIndex
CREATE INDEX "academic_credit_records_student_name_idx" ON "academic_credit_records"("student_name");

-- CreateIndex
CREATE INDEX "academic_credit_records_student_identifier_idx" ON "academic_credit_records"("student_identifier");

-- CreateIndex
CREATE INDEX "academic_credit_records_abc_status_idx" ON "academic_credit_records"("abc_status");

-- CreateIndex
CREATE INDEX "prior_art_searches_project_id_idx" ON "prior_art_searches"("project_id");

-- CreateIndex
CREATE INDEX "milestones_project_id_idx" ON "milestones"("project_id");

-- CreateIndex
CREATE INDEX "industry_contributions_project_id_idx" ON "industry_contributions"("project_id");

-- CreateIndex
CREATE INDEX "industry_contributions_contribution_type_idx" ON "industry_contributions"("contribution_type");

-- CreateIndex
CREATE UNIQUE INDEX "industry_partners_name_key" ON "industry_partners"("name");

-- CreateIndex
CREATE INDEX "industry_partners_owner_id_idx" ON "industry_partners"("owner_id");

-- CreateIndex
CREATE INDEX "industry_partners_sector_idx" ON "industry_partners"("sector");

-- CreateIndex
CREATE INDEX "industry_partners_verified_idx" ON "industry_partners"("verified");

-- CreateIndex
CREATE INDEX "industry_offers_partner_id_idx" ON "industry_offers"("partner_id");

-- CreateIndex
CREATE INDEX "industry_offers_project_id_idx" ON "industry_offers"("project_id");

-- CreateIndex
CREATE INDEX "industry_offers_offer_type_idx" ON "industry_offers"("offer_type");

-- CreateIndex
CREATE INDEX "industry_offers_status_idx" ON "industry_offers"("status");

-- CreateIndex
CREATE UNIQUE INDEX "funding_pledges_payment_link_id_key" ON "funding_pledges"("payment_link_id");

-- CreateIndex
CREATE INDEX "funding_pledges_project_id_idx" ON "funding_pledges"("project_id");

-- CreateIndex
CREATE INDEX "funding_pledges_partner_id_idx" ON "funding_pledges"("partner_id");

-- CreateIndex
CREATE INDEX "funding_pledges_status_idx" ON "funding_pledges"("status");

-- CreateIndex
CREATE INDEX "tranche_releases_pledge_id_idx" ON "tranche_releases"("pledge_id");

-- CreateIndex
CREATE INDEX "tranche_releases_milestone_id_idx" ON "tranche_releases"("milestone_id");

-- CreateIndex
CREATE INDEX "tranche_releases_status_idx" ON "tranche_releases"("status");

-- CreateIndex
CREATE INDEX "project_scheme_matches_project_id_idx" ON "project_scheme_matches"("project_id");

-- CreateIndex
CREATE INDEX "project_scheme_matches_scheme_code_idx" ON "project_scheme_matches"("scheme_code");

-- CreateIndex
CREATE INDEX "deployment_verifications_project_id_idx" ON "deployment_verifications"("project_id");

-- CreateIndex
CREATE INDEX "verification_otps_project_id_idx" ON "verification_otps"("project_id");

-- CreateIndex
CREATE INDEX "verification_otps_requested_by_idx" ON "verification_otps"("requested_by");

-- CreateIndex
CREATE INDEX "verification_otps_expires_at_idx" ON "verification_otps"("expires_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_event_type_idx" ON "notifications"("event_type");

-- CreateIndex
CREATE UNIQUE INDEX "incubation_packages_project_id_key" ON "incubation_packages"("project_id");

-- CreateIndex
CREATE INDEX "incubation_packages_status_idx" ON "incubation_packages"("status");

-- CreateIndex
CREATE INDEX "project_messages_project_id_idx" ON "project_messages"("project_id");

-- CreateIndex
CREATE INDEX "audit_events_entity_type_idx" ON "audit_events"("entity_type");

-- CreateIndex
CREATE INDEX "audit_events_entity_id_idx" ON "audit_events"("entity_id");

-- CreateIndex
CREATE INDEX "audit_events_event_type_idx" ON "audit_events"("event_type");

-- CreateIndex
CREATE INDEX "audit_events_created_at_idx" ON "audit_events"("created_at");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_duplicate_of_fkey" FOREIGN KEY ("duplicate_of") REFERENCES "challenges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_faculty_owner_id_fkey" FOREIGN KEY ("faculty_owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_credit_records" ADD CONSTRAINT "academic_credit_records_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prior_art_searches" ADD CONSTRAINT "prior_art_searches_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "industry_contributions" ADD CONSTRAINT "industry_contributions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "industry_partners" ADD CONSTRAINT "industry_partners_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "industry_offers" ADD CONSTRAINT "industry_offers_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "industry_partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "industry_offers" ADD CONSTRAINT "industry_offers_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funding_pledges" ADD CONSTRAINT "funding_pledges_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "funding_pledges" ADD CONSTRAINT "funding_pledges_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "industry_partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tranche_releases" ADD CONSTRAINT "tranche_releases_pledge_id_fkey" FOREIGN KEY ("pledge_id") REFERENCES "funding_pledges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tranche_releases" ADD CONSTRAINT "tranche_releases_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tranche_releases" ADD CONSTRAINT "tranche_releases_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_scheme_matches" ADD CONSTRAINT "project_scheme_matches_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deployment_verifications" ADD CONSTRAINT "deployment_verifications_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deployment_verifications" ADD CONSTRAINT "deployment_verifications_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_otps" ADD CONSTRAINT "verification_otps_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_otps" ADD CONSTRAINT "verification_otps_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incubation_packages" ADD CONSTRAINT "incubation_packages_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incubation_packages" ADD CONSTRAINT "incubation_packages_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_messages" ADD CONSTRAINT "project_messages_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_messages" ADD CONSTRAINT "project_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
-- NOTE: "supports" and "media_analyses" are appended here (rather than in
-- declaration order) so the tables they reference already exist when this
-- file is replayed top-to-bottom into the pglite test database.
CREATE TABLE "supports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "supports_user_id_challenge_id_key" ON "supports"("user_id", "challenge_id");

-- CreateIndex
CREATE INDEX "supports_user_id_idx" ON "supports"("user_id");

-- CreateIndex
CREATE INDEX "supports_challenge_id_idx" ON "supports"("challenge_id");

-- AddForeignKey
ALTER TABLE "supports" ADD CONSTRAINT "supports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supports" ADD CONSTRAINT "supports_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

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

-- AlterTable
ALTER TABLE "challenges" ADD COLUMN     "reporter_id" TEXT;

-- CreateIndex
CREATE INDEX "challenges_reporter_id_idx" ON "challenges"("reporter_id");

-- AddForeignKey
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
