import os

if os.getenv("LOKNITI_REPOSITORY") == "memory":
    from .memory import repository
else:
    from .postgres import PostgresRepository
    repository = PostgresRepository()

__all__ = ["repository"]
