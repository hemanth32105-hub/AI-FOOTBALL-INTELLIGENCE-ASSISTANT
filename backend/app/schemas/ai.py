from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime, timezone


class OllamaModelInfo(BaseModel):
    name: str
    modified_at: Optional[str] = None
    size: Optional[int] = None
    digest: Optional[str] = None


class AIStatusResponse(BaseModel):
    ollama_available: bool
    ollama_endpoint: str
    active_model: str
    available_models: List[str]
    rag_indexed: bool
    rag_document_count: int
    rag_chunk_count: int
    rag_last_indexed: Optional[str] = None


class AIModelListResponse(BaseModel):
    models: List[str]
    active_model: str


class AIModelSwitchRequest(BaseModel):
    model: str


class AIConfigResponse(BaseModel):
    active_model: str
    temperature: float = 0.3
    max_tokens: int = 1500
    system_prompt: str
    rag_top_k: int = 4
    confidence_threshold: float = 0.35


class EvidenceItem(BaseModel):
    category: str  # e.g. "team_stats", "player_stats", "tactical", "minute_momentum"
    metric: str
    value: Any
    unit: Optional[str] = None
    context: Optional[str] = None


class CoachingCitation(BaseModel):
    document_name: str
    page_number: Optional[int] = None
    chunk_id: str
    section: Optional[str] = None
    similarity_score: float
    excerpt: str


class AIChatMessage(BaseModel):
    id: str
    role: str  # "user" | "assistant" | "system"
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    intent: Optional[str] = None
    evidence: Optional[List[EvidenceItem]] = None
    citations: Optional[List[CoachingCitation]] = None


class AIChatRequest(BaseModel):
    match_id: int
    message: str
    conversation_id: Optional[str] = None
    model: Optional[str] = None
    stream: bool = False


class AIChatResponse(BaseModel):
    conversation_id: str
    message: AIChatMessage
    intent: str
    model_used: str
    execution_time_seconds: float


class AIConversationSummary(BaseModel):
    conversation_id: str
    match_id: int
    title: str
    message_count: int
    created_at: datetime
    updated_at: datetime


class AIConversationDetail(BaseModel):
    conversation_id: str
    match_id: int
    title: str
    messages: List[AIChatMessage]
    created_at: datetime
    updated_at: datetime


class RAGReindexResponse(BaseModel):
    status: str
    documents_indexed: int
    total_chunks: int
    duration_seconds: float
    documents: List[str]
