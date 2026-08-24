from sqlalchemy import text

from app.db.base import Base
from app.db.session import engine


PROTECTED_TABLES = [
    "user_profiles", "challenges", "media_assets", "projects", "milestones",
    "industry_contributions", "deployment_verifications", "notifications",
    "project_messages", "audit_events",
    "project_tasks", "academic_credit_records", "prior_art_searches",
    "industry_partners", "industry_offers", "funding_pledges", "tranche_releases", "project_scheme_matches",
    "verification_otps", "incubation_packages",
]


def initialize() -> None:
    Base.metadata.create_all(engine)
    if engine.name == 'postgresql':
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255)"))
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS mime_type VARCHAR(120)"))
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS size_bytes INTEGER NOT NULL DEFAULT 0"))
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS transcription_status VARCHAR(40) NOT NULL DEFAULT 'not_requested'"))
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS transcript TEXT"))
            connection.execute(text("ALTER TABLE public.media_assets ADD COLUMN IF NOT EXISTS transcript_language VARCHAR(20)"))
            connection.execute(text("ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS review_reason TEXT"))
            connection.execute(text("ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS review_status VARCHAR(30) NOT NULL DEFAULT 'not_required'"))
            connection.execute(text("ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS review_notes TEXT"))
            connection.execute(text("ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.user_profiles(id)"))
            connection.execute(text("ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ"))
            connection.execute(text("CREATE INDEX IF NOT EXISTS ix_challenges_review_status ON public.challenges (review_status)"))
            connection.execute(text("ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS faculty_owner_id UUID REFERENCES public.user_profiles(id)"))
            connection.execute(text("ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS problem_statement TEXT"))
            connection.execute(text("CREATE INDEX IF NOT EXISTS ix_projects_faculty_owner_id ON public.projects (faculty_owner_id)"))
            connection.execute(text("ALTER TABLE public.funding_pledges ADD COLUMN IF NOT EXISTS proof_reference VARCHAR(180)"))
            connection.execute(text("ALTER TABLE public.deployment_verifications ADD COLUMN IF NOT EXISTS media_asset_id UUID REFERENCES public.media_assets(id)"))
            connection.execute(text("ALTER TABLE public.deployment_verifications ADD COLUMN IF NOT EXISTS distance_from_challenge_km DOUBLE PRECISION"))
            connection.execute(text("ALTER TABLE public.deployment_verifications ADD COLUMN IF NOT EXISTS notes TEXT"))
            connection.execute(text("ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(40) NOT NULL DEFAULT 'in_app'"))
            for table in PROTECTED_TABLES:
                connection.execute(text(f'ALTER TABLE public."{table}" ENABLE ROW LEVEL SECURITY'))
                connection.execute(text(f'REVOKE ALL ON TABLE public."{table}" FROM anon, authenticated'))
            connection.execute(text("""
                CREATE OR REPLACE FUNCTION public.prevent_audit_event_changes()
                RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN
                  RAISE EXCEPTION 'audit_events are immutable';
                END;
                $$
            """))
            connection.execute(text("DROP TRIGGER IF EXISTS audit_events_immutable ON public.audit_events"))
            connection.execute(text("""
                CREATE TRIGGER audit_events_immutable
                BEFORE UPDATE OR DELETE ON public.audit_events
                FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_event_changes()
            """))
        print(f"Supabase schema ready: {len(PROTECTED_TABLES)} protected tables")
    else:
        print("Skipped postgres-specific schema alterations for SQLite.")


if __name__ == "__main__":
    initialize()
