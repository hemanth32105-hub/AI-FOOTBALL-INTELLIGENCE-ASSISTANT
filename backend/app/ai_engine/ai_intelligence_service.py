import os
import uuid
import time
import logging
from typing import Dict, Any, List, Optional, AsyncGenerator
from datetime import datetime

from backend.app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    AIChatMessage,
    EvidenceItem,
    CoachingCitation,
    AIStatusResponse,
)
from backend.app.ai_engine.ollama_client import ollama_client
from backend.app.ai_engine.coaching_rag import coaching_rag_service
from backend.app.ai_engine.intent_detector import intent_detector, DetectedIntent
from backend.app.ai_engine.evidence_orchestrator import evidence_orchestrator
from backend.app.ai_engine.conversation_service import conversation_service

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are e-RegragAI V2, an expert Football Intelligence and Tactical Analytics Assistant.
Your objective is to provide elite-level tactical, statistical, and coaching analysis grounded strictly in the provided StatsBomb match evidence and Grassroots Football Coaching (GFCC) documentation.

CORE ANALYSIS DIRECTIVES:
1. STRICT EVIDENCE GROUNDING: Never hallucinate or fabricate statistics, players, events, or scores. Rely exclusively on the provided match data and coaching course excerpts.
2. CANONICAL FOOTBALL CLOCKS: Always use canonical football minute notations when discussing match events and stoppage time (e.g., 45', 45+1' through 45+8' for first-half stoppage; 90', 90+1' through 90+9' for second-half stoppage; 105+1', 120+1', or PEN for shootouts).
3. STATISTICAL PRECISION: When mentioning metrics (Possession %, Shots, xG, Field Tilt %, Territory Dominance, PPDA, Pass Completion %, Player Ratings), cite the exact numerical values provided in the evidence.
4. COACHING PEDAGOGY: When asked coaching or tactical adjustment questions, incorporate relevant pedagogical principles and learning points from the GFCC coaching documentation (Module 6 attacker/defender principles, ball mastery, small-sided games, structured decision-making).
5. PROFESSIONAL TACTICAL TONE: Use established tactical terminology (low block, transitions, half-spaces, rest defense, pressing triggers, direct vertical progression). Format responses clearly with Markdown headers and bullet points.
"""


class AIFootballIntelligenceService:
    def __init__(self):
        self.default_system_prompt = SYSTEM_PROMPT

    async def get_system_status(self) -> AIStatusResponse:
        """Return connectivity and indexing status of the AI engine."""
        ollama_ok = await ollama_client.check_health()
        models = await ollama_client.list_models() if ollama_ok else []
        active_model = await ollama_client.ensure_active_model() if models else ollama_client.active_model
        rag_status = coaching_rag_service.get_status()

        return AIStatusResponse(
            ollama_available=ollama_ok,
            ollama_endpoint=ollama_client.base_url,
            active_model=active_model,
            available_models=models,
            rag_indexed=rag_status.get("indexed", False),
            rag_document_count=rag_status.get("document_count", 0),
            rag_chunk_count=rag_status.get("chunk_count", 0),
            rag_last_indexed=rag_status.get("last_indexed"),
        )

    async def process_chat(self, request: AIChatRequest) -> AIChatResponse:
        """Process chat request end-to-end with intent detection, evidence retrieval, and Ollama."""
        start_time = time.time()

        # 1. Conversation Management
        conversation_id = request.conversation_id
        if not conversation_id:
            conv = conversation_service.create_conversation(
                match_id=request.match_id, initial_title=request.message[:40]
            )
            conversation_id = conv.conversation_id
        else:
            conv = conversation_service.get_conversation(conversation_id)
            if not conv:
                conv = conversation_service.create_conversation(
                    match_id=request.match_id, initial_title=request.message[:40]
                )
                conversation_id = conv.conversation_id

        # Record user message
        user_msg = AIChatMessage(
            id=str(uuid.uuid4()),
            role="user",
            content=request.message,
            timestamp=datetime.utcnow(),
        )
        conversation_service.add_message(conversation_id, user_msg)

        # 2. Intent Detection
        detected_intent = intent_detector.detect(request.message)

        # 3. Structured Evidence Retrieval from Phase 1-7 services
        evidence_bundle = evidence_orchestrator.get_match_evidence(
            match_id=request.match_id, detected_intent=detected_intent
        )
        evidence_items: List[EvidenceItem] = evidence_bundle.get("evidence_items", [])
        markdown_context: str = evidence_bundle.get("markdown_context", "")

        # 4. Coaching Knowledge RAG Retrieval
        citations: List[CoachingCitation] = []
        coaching_context_str = ""
        if detected_intent.is_coaching_query or detected_intent.intent in [
            "COACHING_RECOMMENDATION",
            "TACTICAL_ANALYSIS",
            "GENERAL_MATCH_ANALYSIS",
        ]:
            citations = coaching_rag_service.search(request.message, top_k=3, min_score=0.08)
            if citations:
                citation_lines = ["### GFCC COACHING COURSE KNOWLEDGE (RELEVANT EXCERPTS)"]
                for c in citations:
                    citation_lines.append(
                        f"- Document: {c.document_name} (Page {c.page_number}, Section: {c.section or 'General'})\n"
                        f"  Excerpt: {c.excerpt}"
                    )
                coaching_context_str = "\n\n" + "\n".join(citation_lines)

        # 5. Assemble Prompt
        assembled_prompt = (
            f"USER QUERY: {request.message}\n\n"
            f"=== VERIFIED MATCH EVIDENCE (STATSBOMB DATA) ===\n"
            f"{markdown_context}\n"
            f"{coaching_context_str}\n\n"
            f"=== INSTRUCTIONS ===\n"
            f"Answer the user query accurately using the provided match evidence and coaching principles. "
            f"Adhere strictly to canonical clock representations ($45+1'$, $90+1'$, etc.) and exact numbers."
        )

        # 6. Retrieve recent conversation history
        history = conversation_service.get_recent_history(conversation_id, limit=4)
        chat_messages = []
        for h in history[:-1]:  # Exclude current user message already added
            chat_messages.append({"role": h["role"], "content": h["content"]})
        chat_messages.append({"role": "user", "content": assembled_prompt})

        # 7. Generate Response via Ollama
        target_model = request.model or ollama_client.active_model
        response_text = ""
        model_used = target_model

        try:
            ollama_health = await ollama_client.check_health()
            if ollama_health:
                res = await ollama_client.chat(
                    messages=chat_messages,
                    model=target_model,
                    temperature=0.3,
                    system_prompt=self.default_system_prompt,
                )
                msg_data = res.get("message", {})
                response_text = msg_data.get("content", "").strip()
            else:
                logger.warning("Ollama unavailable, constructing deterministic fallback response.")
                response_text = self._build_offline_fallback(
                    request.message, detected_intent, evidence_bundle, citations
                )
                model_used = "deterministic-evidence-engine"
        except Exception as e:
            logger.error(f"Error calling Ollama chat: {e}. Generating evidence-backed fallback.")
            response_text = self._build_offline_fallback(
                request.message, detected_intent, evidence_bundle, citations
            )
            model_used = "deterministic-evidence-engine"

        # 8. Record Assistant Message
        assistant_msg = AIChatMessage(
            id=str(uuid.uuid4()),
            role="assistant",
            content=response_text,
            timestamp=datetime.utcnow(),
            intent=detected_intent.intent,
            evidence=evidence_items,
            citations=citations,
        )
        conversation_service.add_message(conversation_id, assistant_msg)

        duration = time.time() - start_time
        return AIChatResponse(
            conversation_id=conversation_id,
            message=assistant_msg,
            intent=detected_intent.intent,
            model_used=model_used,
            execution_time_seconds=round(duration, 3),
        )

    async def process_chat_stream(
        self, request: AIChatRequest
    ) -> AsyncGenerator[str, None]:
        """Stream tokens from Ollama for conversational responsiveness."""
        conversation_id = request.conversation_id
        if not conversation_id:
            conv = conversation_service.create_conversation(
                match_id=request.match_id, initial_title=request.message[:40]
            )
            conversation_id = conv.conversation_id

        user_msg = AIChatMessage(
            id=str(uuid.uuid4()),
            role="user",
            content=request.message,
            timestamp=datetime.utcnow(),
        )
        conversation_service.add_message(conversation_id, user_msg)

        detected_intent = intent_detector.detect(request.message)
        evidence_bundle = evidence_orchestrator.get_match_evidence(
            match_id=request.match_id, detected_intent=detected_intent
        )
        evidence_items = evidence_bundle.get("evidence_items", [])
        markdown_context = evidence_bundle.get("markdown_context", "")

        citations: List[CoachingCitation] = []
        coaching_context_str = ""
        if detected_intent.is_coaching_query or detected_intent.intent in [
            "COACHING_RECOMMENDATION",
            "TACTICAL_ANALYSIS",
            "GENERAL_MATCH_ANALYSIS",
        ]:
            citations = coaching_rag_service.search(request.message, top_k=3, min_score=0.08)
            if citations:
                citation_lines = ["### GFCC COACHING COURSE KNOWLEDGE"]
                for c in citations:
                    citation_lines.append(
                        f"- Document: {c.document_name} (Page {c.page_number})\n  Excerpt: {c.excerpt}"
                    )
                coaching_context_str = "\n\n" + "\n".join(citation_lines)

        assembled_prompt = (
            f"USER QUERY: {request.message}\n\n"
            f"=== VERIFIED MATCH EVIDENCE (STATSBOMB DATA) ===\n"
            f"{markdown_context}\n"
            f"{coaching_context_str}\n\n"
            f"Answer accurately based on the evidence."
        )

        target_model = request.model or ollama_client.active_model
        full_response = ""

        try:
            ollama_health = await ollama_client.check_health()
            if ollama_health:
                async for chunk in ollama_client.chat_stream(
                    messages=[{"role": "user", "content": assembled_prompt}],
                    model=target_model,
                    temperature=0.3,
                    system_prompt=self.default_system_prompt,
                ):
                    full_response += chunk
                    yield chunk
            else:
                fallback = self._build_offline_fallback(
                    request.message, detected_intent, evidence_bundle, citations
                )
                full_response = fallback
                yield fallback
        except Exception as e:
            logger.error(f"Stream error: {e}")
            fallback = self._build_offline_fallback(
                request.message, detected_intent, evidence_bundle, citations
            )
            full_response = fallback
            yield fallback

        # Save assistant message with evidence
        assistant_msg = AIChatMessage(
            id=str(uuid.uuid4()),
            role="assistant",
            content=full_response,
            timestamp=datetime.utcnow(),
            intent=detected_intent.intent,
            evidence=evidence_items,
            citations=citations,
        )
        conversation_service.add_message(conversation_id, assistant_msg)

    def _build_offline_fallback(
        self,
        query: str,
        intent: DetectedIntent,
        evidence: Dict[str, Any],
        citations: List[CoachingCitation],
    ) -> str:
        """Deterministic evidence summary returned when local LLM server is temporarily unreachable."""
        md = evidence.get("markdown_context", "")
        home = evidence.get("home_team", "Home Team")
        away = evidence.get("away_team", "Away Team")

        lines = [
            f"### AI Football Intelligence — Match Evidence Summary",
            f"*(Generated from authoritative StatsBomb analytics services for {home} vs {away})*",
            "",
            f"**Detected Query Intent:** `{intent.intent}`",
            "",
            "#### Match Analytical Findings:",
            md,
        ]

        if citations:
            lines.append("")
            lines.append("#### Relevant Coaching Course Principles (GFCC Part II):")
            for c in citations:
                lines.append(
                    f"- **{c.document_name}** (Page {c.page_number}, Section: {c.section or 'Course Content'}): {c.excerpt}"
                )

        return "\n".join(lines)


ai_football_intelligence_service = AIFootballIntelligenceService()
