"""Database engine, session factory, and declarative base for the backend."""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Absolute path so the DB lands in backend/ regardless of the current working directory.
DATABASE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "app.db")
DATABASE_URL = f"sqlite:///{DATABASE_FILE}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},  # Needed for SQLite + FastAPI threads
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def init_db() -> None:
    """Create all tables (idempotent)."""
    from backend import models  # noqa: F401  (import registers model metadata)

    Base.metadata.create_all(bind=engine)


# Create tables on import so a fresh `app.db` is ready immediately.
init_db()


def get_db():
    """Yield a fresh database session per request, closing it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
