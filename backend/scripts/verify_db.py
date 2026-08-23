from sqlalchemy import inspect, text

from app.db.session import engine

EXPECTED = {
    "user_profiles", "challenges", "media_assets", "projects", "milestones",
    "industry_contributions", "deployment_verifications", "notifications",
    "project_messages", "audit_events",
}

names = set(inspect(engine).get_table_names())
with engine.connect() as connection:
    database = connection.execute(text("SELECT current_database()" )).scalar_one()
    rls_count = connection.execute(
        text("SELECT count(1) FROM pg_class WHERE relname = ANY(:names) AND relrowsecurity"),
        {"names": list(EXPECTED)},
    ).scalar_one()

print(f"database={database}")
print(f"tables={len(EXPECTED & names)}/{len(EXPECTED)}")
print(f"rls={rls_count}/{len(EXPECTED)}")
