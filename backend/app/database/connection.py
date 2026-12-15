from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import BASE_DIR, settings

# Ensure the storage/ folder exists before SQLite creates app.db
(BASE_DIR / "storage").mkdir(parents=True, exist_ok=True)

# check_same_thread=False is required for SQLite compatibility with FastAPI
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency generator that yields a DB session and closes it safely."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()