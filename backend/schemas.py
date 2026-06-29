from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class StoryInput(BaseModel):
    story_text: str


class TTSInput(BaseModel):
    story_text: str
    language: str = "en"


class ConfusingSection(BaseModel):
    text: str
    reason: str
    confidence: float


class SlowSection(BaseModel):
    paragraph: int
    reason: str
    confidence: float


class EmotionalPeak(BaseModel):
    paragraph: int
    emotion: str
    reason: str
    confidence: float


class RepetitiveLine(BaseModel):
    text: str
    reason: str
    confidence: float


class StrongLine(BaseModel):
    text: str
    reason: str
    confidence: float


class SuggestedFix(BaseModel):
    original: str
    suggestion: str
    reason: str


class StoryFeedback(BaseModel):
    overall_impression: str
    reader_profile: str = "general_reader"
    confusing_sections: List[ConfusingSection] = []
    slow_sections: List[SlowSection] = []
    emotional_peaks: List[EmotionalPeak] = []
    repetitive_lines: List[RepetitiveLine] = []
    strong_lines: List[StrongLine] = []
    suggested_fixes: List[SuggestedFix] = []
    summary: str
    confidence_overall: float


class HealthResponse(BaseModel):
    status: str
    app: str
    offline_ready: bool
    cpu_first: bool


class TTSResponse(BaseModel):
    audio_file: Optional[str] = None
    duration_seconds: float = 0
    tts_engine: str
    status: str


class MetricsResponse(BaseModel):
    last_inference_time_seconds: float
    last_tts_time_seconds: float
    cpu_usage_percent: float
    memory_usage_mb: float
    offline_mode: bool
    cpu_only: bool
    model: str
    runtime: str


class Draft(BaseModel):
    id: int
    title: Optional[str] = None
    story_text: str
    created_at: datetime
    updated_at: Optional[datetime] = None


class FeedbackRecord(BaseModel):
    id: int
    draft_id: int
    feedback_json: str
    created_at: datetime
    model: str
    runtime: str


class NarrationRecord(BaseModel):
    id: int
    draft_id: int
    audio_file: Optional[str] = None
    tts_engine: str
    duration_seconds: float
    created_at: datetime


class MetricsRecord(BaseModel):
    id: int
    draft_id: Optional[int] = None
    operation: str
    duration_seconds: float
    cpu_usage_percent: float
    memory_usage_mb: float
    created_at: datetime


class RephraseInput(BaseModel):
    text: str


class RephraseResponse(BaseModel):
    suggestions: List[str]
