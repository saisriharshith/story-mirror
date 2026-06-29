from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from .config import DATABASE_URL

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class DraftDB(Base):
    __tablename__ = "drafts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=True)
    story_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=True)


class FeedbackDB(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    draft_id = Column(Integer, ForeignKey("drafts.id"), nullable=False)
    feedback_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    model = Column(String, default="qwen2.5:1.5b")
    runtime = Column(String, default="Ollama CPU mode")


class NarrationDB(Base):
    __tablename__ = "narrations"

    id = Column(Integer, primary_key=True, index=True)
    draft_id = Column(Integer, ForeignKey("drafts.id"), nullable=False)
    audio_file = Column(String, nullable=True)
    tts_engine = Column(String, default="macos_say")
    duration_seconds = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class MetricsDB(Base):
    __tablename__ = "metrics"

    id = Column(Integer, primary_key=True, index=True)
    draft_id = Column(Integer, ForeignKey("drafts.id"), nullable=True)
    operation = Column(String, nullable=False)
    duration_seconds = Column(Float, default=0)
    cpu_usage_percent = Column(Float, default=0)
    memory_usage_mb = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


def init_db():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def save_draft(story_text: str, title: str = None) -> int:
    db = SessionLocal()
    try:
        draft = DraftDB(story_text=story_text, title=title)
        db.add(draft)
        db.commit()
        db.refresh(draft)
        return draft.id
    finally:
        db.close()


def save_feedback(
    draft_id: int,
    feedback_json: str,
    model: str = "qwen2.5:1.5b",
    runtime: str = "Ollama CPU mode",
) -> int:
    db = SessionLocal()
    try:
        feedback = FeedbackDB(
            draft_id=draft_id, feedback_json=feedback_json, model=model, runtime=runtime
        )
        db.add(feedback)
        db.commit()
        db.refresh(feedback)
        return feedback.id
    finally:
        db.close()


def save_narration(
    draft_id: int, audio_file: str, tts_engine: str, duration_seconds: float
) -> int:
    db = SessionLocal()
    try:
        narration = NarrationDB(
            draft_id=draft_id,
            audio_file=audio_file,
            tts_engine=tts_engine,
            duration_seconds=duration_seconds,
        )
        db.add(narration)
        db.commit()
        db.refresh(narration)
        return narration.id
    finally:
        db.close()


def save_metrics(
    draft_id: int,
    operation: str,
    duration_seconds: float,
    cpu_usage_percent: float,
    memory_usage_mb: float,
) -> int:
    db = SessionLocal()
    try:
        metrics = MetricsDB(
            draft_id=draft_id,
            operation=operation,
            duration_seconds=duration_seconds,
            cpu_usage_percent=cpu_usage_percent,
            memory_usage_mb=memory_usage_mb,
        )
        db.add(metrics)
        db.commit()
        db.refresh(metrics)
        return metrics.id
    finally:
        db.close()


def get_latest_metrics() -> dict:
    db = SessionLocal()
    try:
        metrics = db.query(MetricsDB).order_by(MetricsDB.id.desc()).first()
        if metrics:
            return {
                "last_inference_time_seconds": (
                    metrics.duration_seconds if metrics.operation == "analyze" else 0
                ),
                "last_tts_time_seconds": (
                    metrics.duration_seconds if metrics.operation == "tts" else 0
                ),
                "cpu_usage_percent": metrics.cpu_usage_percent,
                "memory_usage_mb": metrics.memory_usage_mb,
                "offline_mode": True,
                "cpu_only": True,
                "model": "qwen2.5:1.5b",
                "runtime": "Ollama CPU mode",
            }
        return {
            "last_inference_time_seconds": 0,
            "last_tts_time_seconds": 0,
            "cpu_usage_percent": 0,
            "memory_usage_mb": 0,
            "offline_mode": True,
            "cpu_only": True,
            "model": "qwen2.5:1.5b",
            "runtime": "Ollama CPU mode",
        }
    finally:
        db.close()
