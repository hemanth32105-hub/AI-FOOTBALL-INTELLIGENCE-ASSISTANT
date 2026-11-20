from backend.app.ai_engine.ollama_client import OllamaClient, ollama_client
from backend.app.ai_engine.coaching_rag import CoachingRAGService, coaching_rag_service
from backend.app.ai_engine.intent_detector import IntentDetector, intent_detector, DetectedIntent
from backend.app.ai_engine.evidence_orchestrator import EvidenceOrchestrator, evidence_orchestrator
from backend.app.ai_engine.conversation_service import ConversationService, conversation_service
from backend.app.ai_engine.ai_intelligence_service import (
    AIFootballIntelligenceService,
    ai_football_intelligence_service,
)

__all__ = [
    "OllamaClient",
    "ollama_client",
    "CoachingRAGService",
    "coaching_rag_service",
    "IntentDetector",
    "intent_detector",
    "DetectedIntent",
    "EvidenceOrchestrator",
    "evidence_orchestrator",
    "ConversationService",
    "conversation_service",
    "AIFootballIntelligenceService",
    "ai_football_intelligence_service",
]
