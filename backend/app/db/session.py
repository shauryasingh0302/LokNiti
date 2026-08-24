from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings

settings = get_settings()
if not settings.database_url:
    raise RuntimeError("DATABASE_URL is not configured")

engine_kwargs = {
    "pool_pre_ping": True,
}
if "postgresql" in settings.sqlalchemy_database_url:
    engine_kwargs.update({
        "pool_size": 5,
        "max_overflow": 5,
        "connect_args": {"sslmode": "require"}
    })
else:
    engine_kwargs.update({
        "connect_args": {"check_same_thread": False}
    })

engine = create_engine(settings.sqlalchemy_database_url, **engine_kwargs)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
