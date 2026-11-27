import os
import re
import json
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
from backend.app.services.player_analytics_service import player_analytics_service

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are e-RegragAI V2. Provide elite tactical and coaching analysis strictly grounded in provided StatsBomb match evidence and GFCC principles.
GROUNDING DIRECTIVES:
1. Cite match minutes (e.g. 23') ONLY for verified goal events; never attach minutes to match-wide metrics (PPDA, Field Tilt) or unrelated players.
2. Higher PPDA indicates lower pressing intensity. Distinguish shots taken vs conceded.
3. Never invent unrecorded metrics. If missing, state: 'The available match data does not provide this breakdown.'
4. When tactical or coaching recommendations are requested, deliver concise, structured recommendations under 80 words without conversational filler. For descriptive player comparisons, focus on comparative analysis and match impact."""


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
        known_players = None
        if request.match_id:
            try:
                lineup = player_analytics_service.get_match_players(request.match_id)
                if lineup:
                    known_players = [p.player_name for p in (lineup.home_players + lineup.away_players)]
            except Exception:
                pass
        detected_intent = intent_detector.detect(request.message, known_players=known_players)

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
            citations = coaching_rag_service.search(request.message, top_k=1, min_score=0.05)
            if citations:
                c = citations[0]
                excerpt = c.excerpt[:140].strip() if len(c.excerpt) > 140 else c.excerpt.strip()
                coaching_context_str = (
                    f"\nGFCC Principle ({c.document_name}, p.{c.page_number}): \"{excerpt}\""
                )

        # 5. Assemble Prompt (Condensed for host CPU inference efficiency & grounded for accuracy)
        condensed_evidence = self._condense_evidence_for_prompt(
            evidence_bundle, intent=detected_intent, query=request.message, match_id=request.match_id
        )
        intent_instructions = self._build_intent_instructions(request.message, detected_intent)
        if detected_intent and detected_intent.intent == "PLAYER_COMPARISON":
            grounding_suffix = (
                "- Ground all claims strictly in the verified player evidence and deterministic comparisons above.\n"
                "- Never reverse or contradict the pre-computed comparison leaders or differences.\n"
                "- Discuss all verified player metrics provided without claiming they are unavailable."
            )
        else:
            grounding_suffix = (
                "- Ground all claims in evidence. PPDA/Field Tilt are match-wide (no minutes). Higher PPDA = lower pressing.\n"
                "- If metrics are missing, state: 'The available match data does not provide this breakdown.'"
            )
        assembled_prompt = (
            f"QUERY: {request.message}\n\n"
            f"MATCH EVIDENCE:\n"
            f"{condensed_evidence}{coaching_context_str}\n\n"
            f"INSTRUCTIONS:\n"
            f"{intent_instructions}\n"
            f"{grounding_suffix}"
        )

        # 6. Retrieve recent conversation history & sanitize context
        # Restrict to immediately preceding turn (1 exchange) to bound token budget
        history = conversation_service.get_recent_history(conversation_id, limit=3)
        unfiltered_history = history[:-1] if history else []
        chat_messages = self._sanitize_chat_history(unfiltered_history)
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

        known_players = None
        if request.match_id:
            try:
                lineup = player_analytics_service.get_match_players(request.match_id)
                if lineup:
                    known_players = [p.player_name for p in (lineup.home_players + lineup.away_players)]
            except Exception:
                pass
        detected_intent = intent_detector.detect(request.message, known_players=known_players)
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
            citations = coaching_rag_service.search(request.message, top_k=1, min_score=0.05)
            if citations:
                c = citations[0]
                excerpt = c.excerpt[:140].strip() if len(c.excerpt) > 140 else c.excerpt.strip()
                coaching_context_str = (
                    f"\nGFCC Principle ({c.document_name}, p.{c.page_number}): \"{excerpt}\""
                )

        condensed_evidence = self._condense_evidence_for_prompt(
            evidence_bundle, intent=detected_intent, query=request.message, match_id=request.match_id
        )
        intent_instructions = self._build_intent_instructions(request.message, detected_intent)
        if detected_intent and detected_intent.intent == "PLAYER_COMPARISON":
            grounding_suffix = (
                "- Ground all claims strictly in the verified player evidence and deterministic comparisons above.\n"
                "- Never reverse or contradict the pre-computed comparison leaders or differences.\n"
                "- Discuss all verified player metrics provided without claiming they are unavailable."
            )
        else:
            grounding_suffix = (
                "- Ground all claims in evidence. PPDA/Field Tilt are match-wide (no minutes). Higher PPDA = lower pressing.\n"
                "- If metrics are missing, state: 'The available match data does not provide this breakdown.'"
            )
        assembled_prompt = (
            f"QUERY: {request.message}\n\n"
            f"MATCH EVIDENCE:\n"
            f"{condensed_evidence}{coaching_context_str}\n\n"
            f"INSTRUCTIONS:\n"
            f"{intent_instructions}\n"
            f"{grounding_suffix}"
        )

        history = conversation_service.get_recent_history(conversation_id, limit=3)
        unfiltered_history = history[:-1] if history else []
        chat_messages = self._sanitize_chat_history(unfiltered_history)
        chat_messages.append({"role": "user", "content": assembled_prompt})

        target_model = request.model or ollama_client.active_model
        full_response = ""

        try:
            ollama_health = await ollama_client.check_health()
            if ollama_health:
                async for chunk in ollama_client.chat_stream(
                    messages=chat_messages,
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

        # Emit final completion payload with metadata so frontend receives intent, evidence, citations
        completion_payload = json.dumps({
            "status": "completed",
            "conversation_id": conversation_id,
            "intent": detected_intent.intent,
            "confidence": getattr(detected_intent, "confidence", 1.0),
            "analysis": full_response,
            "is_fallback": self._is_fallback_message(full_response),
            "evidence": [e.dict() for e in evidence_items] if evidence_items else [],
            "citations": [c.dict() for c in citations] if citations else [],
        })
        yield completion_payload

    @staticmethod
    def _is_fallback_message(content: str) -> bool:
        """Identify deterministic fallback dossiers or server error reports to exclude from LLM context."""
        if not content:
            return False
        return (
            "### AI Football Intelligence — Match Evidence Summary" in content
            or "*(Generated from authoritative StatsBomb analytics services" in content
            or "#### Match Analytical Findings:" in content
            or "Error: Unable to process response." in content
        )

    def _sanitize_chat_history(self, history: List[Dict[str, str]]) -> List[Dict[str, str]]:
        """
        Sanitize conversation history supplied to LLM:
        - Excludes massive deterministic fallback dossiers to prevent CPU prompt explosion.
        - Truncates legitimate assistant responses to stay within token budget.
        - Keeps context relevant and concise.
        """
        sanitized = []
        for h in history:
            role = h.get("role", "")
            content = h.get("content", "").strip()
            if not content:
                continue

            if role == "assistant":
                if self._is_fallback_message(content):
                    continue
                if len(content) > 350:
                    content = content[:350].rsplit(" ", 1)[0] + "..."
                sanitized.append({"role": "assistant", "content": content})
            elif role == "user":
                if len(content) > 200:
                    content = content[:200].strip()
                sanitized.append({"role": "user", "content": content})
        return sanitized

    def _build_intent_instructions(self, query: str, intent: Optional[DetectedIntent]) -> str:
        """Construct question-specific instructions matched to the detected intent."""
        q_lower = query.lower() if query else ""
        intent_name = intent.intent if intent else "TACTICAL_ANALYSIS"

        # Dedicated check for formation / lineup recommendation queries
        if (
            intent_name == "FORMATION_RECOMMENDATION"
            or any(w in q_lower for w in ["best formation", "recommended formation", "formation recommendation"])
            or (any(w in q_lower for w in ["formation", "lineup", "tactical shape", "shape", "playing system"])
                and any(w in q_lower for w in ["recommend", "suggest", "best", "suitable", "optimal", "which"]))
        ):
            return (
                "1. In under 80 words, recommend the best formation for the requested team using only the verified starting XI and roles provided above.\n"
                "2. Explain the tactical rationale based on player strengths. Clearly state that this is a historical tactical recommendation, not an assessment of current squad fitness or availability.\n"
                "3. Do not invent players or positions absent from the evidence."
            )

        if intent_name == "DATA_AVAILABILITY":
            return (
                "1. In under 80 words, address data availability and coverage: evaluate verified player ratings, "
                "confidence levels, and statistical tracking coverage directly. Clearly state data limitations "
                "or unrecorded metrics without speculating."
            )

        if intent_name == "PLAYER_COMPARISON":
            wants_recommendations = any(
                w in q_lower for w in ["recommend", "recommendation", "coaching", "advice", "improve", "improvement", "suggest", "suggestion"]
            )
            rec_instruction = (
                "5. Provide 1-2 concise tactical recommendations grounded directly in the verified player performance metrics."
                if wants_recommendations
                else "5. Do NOT include a tactical recommendations or coaching section, as recommendations were not requested. Conclude cleanly with the overall match impact."
            )
            return (
                "1. Compare the requested players using ONLY the verified statistics and pre-computed deterministic comparisons provided in the evidence.\n"
                "2. Strictly follow the pre-computed comparison leaders and differences. Never reverse comparison operators or claim the trailing player had more.\n"
                "3. You are explicitly authorized to discuss all verified metrics provided: Rating, Goals, xG, Shots, Shots on Target, Completed Passes, Key Passes, Progressive Passes, Carries, Tackles, and Pressures. Do NOT claim any of these metrics are missing or unavailable.\n"
                "4. Distinguish verified statistical data from tactical interpretation, explaining the tactical meaning and overall match impact of the performance differences.\n"
                f"{rec_instruction}"
            )

        if intent_name == "PLAYER_ANALYSIS":
            return (
                "1. Evaluate the requested or top rated players using ONLY the verified individual statistics present in the evidence.\n"
                "2. State actual player names, ratings, goals, xG, shots, shots on target, completed passes, key passes, progressive passes, carries, tackles, and pressures directly from the evidence.\n"
                "3. Never invent unrecorded player statistics. If a specific metric is not provided in the evidence, explicitly state that it is unavailable.\n"
                "4. Distinguish verified statistical data from tactical interpretation."
            )

        if intent_name == "COACHING_RECOMMENDATION":
            return (
                "1. In under 80 words, provide 2-3 concise coaching recommendations grounded directly in the "
                "cited GFCC curriculum principles and verified match weaknesses."
            )

        if intent_name == "MINUTE_ANALYSIS":
            return (
                "1. In under 80 words, explain the key chronological turning points, period activity, and momentum shifts "
                "using only verified clock timestamps and period breakdowns from the match evidence."
            )

        if intent_name in ["TEAM_ANALYSIS", "GENERAL_MATCH_ANALYSIS"]:
            return (
                "1. In under 80 words, summarize match performance and team execution using verified score, "
                "shot counts, possession, territory share, and pressing metrics."
            )

        # Default TACTICAL_ANALYSIS
        return (
            "1. In under 80 words, analyze tactical structure, pressing intensity (PPDA), and field tilt "
            "to answer the query, providing concise tactical insights based strictly on the evidence."
        )

    def _extract_player_metrics_dict(
        self,
        p_name: str,
        s_data: Dict[str, str],
        p_detail: Optional[Any] = None,
    ) -> Dict[str, Any]:
        """Extract all 11 core player metrics into a standardized numerical dictionary."""
        metrics: Dict[str, Any] = {
            "name": p_name,
            "rating": None,
            "goals": None,
            "xg": None,
            "shots": None,
            "shots_on_target": None,
            "completed_passes": None,
            "total_passes": None,
            "key_passes": None,
            "progressive_passes": None,
            "carries": None,
            "tackles": None,
            "pressures": None,
        }

        # 1. Prefer high-precision direct analytics object if available
        if p_detail is not None:
            try:
                metrics["rating"] = round(float(p_detail.rating.overall_rating), 2)
                metrics["goals"] = int(p_detail.attacking.goals.value or 0)
                metrics["xg"] = round(float(p_detail.attacking.xg.value or 0.0), 3)
                metrics["shots"] = int(p_detail.attacking.total_shots.value or 0)
                metrics["shots_on_target"] = int(p_detail.attacking.shots_on_target.value or 0)
                metrics["completed_passes"] = int(p_detail.passing.completed_passes.value or 0)
                metrics["total_passes"] = int(p_detail.passing.total_passes.value or 0)
                metrics["key_passes"] = int(p_detail.passing.key_passes.value or 0)
                metrics["progressive_passes"] = int(p_detail.passing.progressive_passes.value or 0)
                metrics["carries"] = int(p_detail.attacking.successful_carries.value or 0)
                metrics["tackles"] = int(p_detail.defensive.tackles.value or 0)
                metrics["pressures"] = int(p_detail.defensive.pressures.value or 0)
                return metrics
            except Exception as e:
                logger.warning(f"Error reading p_detail for {p_name}: {e}")

        # 2. Parse from s_data (evidence_items)
        r_match = re.search(r"([0-9.]+)", s_data.get("Rating", ""))
        if r_match:
            try:
                metrics["rating"] = float(r_match.group(1))
            except ValueError:
                pass

        goals_str = s_data.get("Goals", "")
        g_match = re.search(r"^(\d+)", goals_str)
        if g_match:
            try:
                metrics["goals"] = int(g_match.group(1))
            except ValueError:
                pass
        xg_match = re.search(r"xG\s+([0-9.]+)", goals_str)
        if xg_match:
            try:
                metrics["xg"] = float(xg_match.group(1))
            except ValueError:
                pass

        shots_str = s_data.get("Shots", "")
        sh_match = re.search(r"^(\d+)", shots_str)
        if sh_match:
            try:
                metrics["shots"] = int(sh_match.group(1))
            except ValueError:
                pass
        sot_match = re.search(r"(\d+)\s+on target", shots_str)
        if sot_match:
            try:
                metrics["shots_on_target"] = int(sot_match.group(1))
            except ValueError:
                pass

        passes_str = s_data.get("Passes", "")
        pc_match = re.search(r"^(\d+)/", passes_str)
        if pc_match:
            try:
                metrics["completed_passes"] = int(pc_match.group(1))
            except ValueError:
                pass
        pt_match = re.search(r"^\d+/(\d+)", passes_str)
        if pt_match:
            try:
                metrics["total_passes"] = int(pt_match.group(1))
            except ValueError:
                pass
        kp_match = re.search(r"(\d+)\s+key", passes_str)
        if kp_match:
            try:
                metrics["key_passes"] = int(kp_match.group(1))
            except ValueError:
                pass
        pp_match = re.search(r"(\d+)\s+prog", passes_str)
        if pp_match:
            try:
                metrics["progressive_passes"] = int(pp_match.group(1))
            except ValueError:
                pass

        actions_str = s_data.get("Actions", "") or s_data.get("Defending", "")
        ca_match = re.search(r"(\d+)\s+carries", actions_str)
        if ca_match:
            try:
                metrics["carries"] = int(ca_match.group(1))
            except ValueError:
                pass
        tk_match = re.search(r"(\d+)\s+tackles", actions_str)
        if tk_match:
            try:
                metrics["tackles"] = int(tk_match.group(1))
            except ValueError:
                pass
        pr_match = re.search(r"(\d+)\s+pressures", actions_str)
        if pr_match:
            try:
                metrics["pressures"] = int(pr_match.group(1))
            except ValueError:
                pass

        return metrics

    def _format_player_metrics_line(self, p_name: str, team_ctx: str, m: Dict[str, Any]) -> str:
        """Format every metric as a separate labelled field without nested parentheses."""
        parts = []
        if m.get("rating") is not None:
            parts.append(f"Rating: {m['rating']:.2f}")
        if m.get("goals") is not None:
            parts.append(f"Goals: {m['goals']}")
        if m.get("xg") is not None:
            xg_val = m["xg"]
            xg_str = f"{xg_val:.3f}" if isinstance(xg_val, float) and len(str(xg_val).split(".")[-1]) > 2 else f"{xg_val}"
            parts.append(f"xG: {xg_str}")
        if m.get("shots") is not None:
            parts.append(f"Shots: {m['shots']}")
        if m.get("shots_on_target") is not None:
            parts.append(f"Shots on Target: {m['shots_on_target']}")
        if m.get("completed_passes") is not None:
            tot = f"/{m['total_passes']}" if m.get("total_passes") is not None else ""
            parts.append(f"Completed Passes: {m['completed_passes']}{tot}")
        if m.get("key_passes") is not None:
            parts.append(f"Key Passes: {m['key_passes']}")
        if m.get("progressive_passes") is not None:
            parts.append(f"Progressive Passes: {m['progressive_passes']}")
        if m.get("carries") is not None:
            parts.append(f"Carries: {m['carries']}")
        if m.get("tackles") is not None:
            parts.append(f"Tackles: {m['tackles']}")
        if m.get("pressures") is not None:
            parts.append(f"Pressures: {m['pressures']}")

        header = f"Player: {p_name}"
        if team_ctx:
            header += f" ({team_ctx})"
        return f"{header} — " + ", ".join(parts)

    def _precompute_deterministic_comparisons(
        self,
        p1: Dict[str, Any],
        p2: Dict[str, Any],
    ) -> List[str]:
        """
        Deterministically compare two players across all 11 metrics in Python.
        Computes differences, identifies leader, and formats strictly.
        """
        def get_short_name(full_name: str) -> str:
            lower = full_name.lower()
            if "messi" in lower:
                return "Messi"
            if "mbapp" in lower:
                return "Mbappé"
            parts = full_name.split()
            return parts[-1] if len(parts) > 1 else full_name

        s1 = get_short_name(p1["name"])
        s2 = get_short_name(p2["name"])

        metric_specs = [
            ("Goals", "goals", "{:d}", "{:d}"),
            ("Rating", "rating", "{:.2f}", "{:.2f}"),
            ("xG", "xg", "{:.3f}", "{:.3f}"),
            ("Shots", "shots", "{:d}", "{:d}"),
            ("Shots on target", "shots_on_target", "{:d}", "{:d}"),
            ("Completed passes", "completed_passes", "{:d}", "{:d}"),
            ("Key passes", "key_passes", "{:d}", "{:d}"),
            ("Progressive passes", "progressive_passes", "{:d}", "{:d}"),
            ("Carries", "carries", "{:d}", "{:d}"),
            ("Tackles", "tackles", "{:d}", "{:d}"),
            ("Pressures", "pressures", "{:d}", "{:d}"),
        ]

        comp_lines = []
        for label, key, val_fmt, diff_fmt in metric_specs:
            v1 = p1.get(key)
            v2 = p2.get(key)
            if v1 is None or v2 is None:
                continue

            if v1 > v2:
                diff = v1 - v2
                comp_lines.append(
                    f"- {label}: {s1} {val_fmt.format(v1)} > {s2} {val_fmt.format(v2)} "
                    f"[Difference: +{diff_fmt.format(diff)} {s1} | Leader: {s1}]"
                )
            elif v2 > v1:
                diff = v2 - v1
                comp_lines.append(
                    f"- {label}: {s2} {val_fmt.format(v2)} > {s1} {val_fmt.format(v1)} "
                    f"[Difference: +{diff_fmt.format(diff)} {s2} | Leader: {s2}]"
                )
            else:
                comp_lines.append(
                    f"- {label}: {s1} {val_fmt.format(v1)} == {s2} {val_fmt.format(v2)} [Tied]"
                )

        return comp_lines

    def _condense_evidence_for_prompt(
        self,
        evidence: Dict[str, Any],
        intent: Optional[DetectedIntent] = None,
        query: Optional[str] = None,
        match_id: Optional[int] = None,
    ) -> str:
        """Construct high-density match facts summary with deterministic comparisons and grounded event attribution."""
        items = evidence.get("evidence_items", [])
        if not items:
            md = evidence.get("markdown_context", "")
            return md[:300] if len(md) > 300 else md

        home = evidence.get("home_team", "Home Team")
        away = evidence.get("away_team", "Away Team")

        score = ""
        formations = ""
        home_shots = None
        away_shots = None
        home_sot = None
        away_sot = None
        home_tilt = None
        away_tilt = None
        home_ppda = None
        away_ppda = None

        home_players = []
        away_players = []
        goal_events = []
        player_stats_map = {}

        q_lower = query.lower() if query else ""
        intent_name = intent.intent if intent else ""
        is_player_query = intent_name in ["PLAYER_ANALYSIS", "PLAYER_COMPARISON", "DATA_AVAILABILITY"]
        is_formation_query = (
            intent_name == "FORMATION_RECOMMENDATION"
            or any(w in q_lower for w in ["best formation", "recommended formation", "formation recommendation"])
            or (any(w in q_lower for w in ["formation", "lineup", "tactical shape", "shape", "playing system"])
                and any(w in q_lower for w in ["recommend", "suggest", "best", "suitable", "optimal", "which"]))
        )

        for it in items:
            cat = it.category
            val = str(it.value)
            if "N/A" in val:
                continue
            if cat == "match_facts" and it.metric == "Score":
                score = f"Match: {val}"
            elif cat == "tactical" and it.metric == "Formations":
                formations = f"Formations: {val}"
            elif cat == "team_stats" and it.metric == "Total Shots":
                parts = val.split(" vs ")
                if len(parts) == 2:
                    home_shots, away_shots = parts[0].strip(), parts[1].strip()
            elif cat == "team_stats" and it.metric == "Shots on Target":
                parts = val.split(" vs ")
                if len(parts) == 2:
                    home_sot, away_sot = parts[0].strip(), parts[1].strip()
            elif cat == "tactical" and it.metric == "Field Tilt":
                parts = val.replace("%", "").split(" vs ")
                if len(parts) == 2:
                    try:
                        home_tilt = float(parts[0].strip())
                        away_tilt = float(parts[1].strip())
                    except ValueError:
                        pass
            elif cat == "tactical" and it.metric == "PPDA":
                parts = val.split(" vs ")
                if len(parts) == 2:
                    try:
                        home_ppda = float(parts[0].strip())
                        away_ppda = float(parts[1].strip())
                    except ValueError:
                        pass
            elif cat == "player_stats":
                metric_name = it.metric
                matched_suffix = None
                for suffix in ["Rating", "Goals", "Shots", "Passes", "Actions", "Defending", "Carries"]:
                    if metric_name.endswith(" " + suffix):
                        p_name = metric_name[:-len(" " + suffix)].strip()
                        matched_suffix = suffix
                        break
                if not matched_suffix:
                    p_name = metric_name.replace(" Rating", "").strip()
                    matched_suffix = "Rating"

                if p_name not in player_stats_map:
                    player_stats_map[p_name] = {"team": it.context or ""}
                player_stats_map[p_name][matched_suffix] = val

                if matched_suffix == "Rating":
                    p_rating = val.split("[")[0].strip()
                    ctx = it.context or ""
                    if home in ctx:
                        home_players.append(f"{p_name} ({p_rating})")
                    elif away in ctx:
                        away_players.append(f"{p_name} ({p_rating})")
                    else:
                        home_players.append(f"{p_name} ({p_rating})")
            elif cat == "minute_events":
                if "GOAL" in it.context or "Goal" in it.value or "goal" in it.context.lower():
                    m = it.metric.replace("Event at ", "").strip()
                    if "Own Goal For" in it.value:
                        continue  # Deduplicate against own goal against
                    clean_ctx = it.context.replace("OWN GOAL! ", "Own Goal: ").replace("GOAL! ", "").rstrip(".")
                    goal_events.append(f"{m} {clean_ctx}")

        # Intent-tailored evidence assembly
        if is_player_query:
            lines = [score] if score else []
            if player_stats_map:
                p_analytics_cache = {}
                if match_id:
                    try:
                        lineup = player_analytics_service.get_match_players(match_id)
                        if lineup:
                            for pl in (lineup.home_players + lineup.away_players):
                                pl_norm = pl.player_name.lower()
                                for pk in player_stats_map.keys():
                                    if pk.lower() in pl_norm or pl_norm in pk.lower() or any(part in pl_norm for part in pk.lower().split() if len(part) >= 4 and part not in ["lionel", "kylian"]):
                                        try:
                                            p_analytics_cache[pk] = player_analytics_service.get_player_analytics(match_id, pl.player_id)
                                        except Exception:
                                            pass
                    except Exception:
                        pass

                parsed_player_metrics = []
                for p_name, s_data in player_stats_map.items():
                    team_ctx = s_data.get("team", "")
                    p_det = p_analytics_cache.get(p_name)
                    m = self._extract_player_metrics_dict(p_name, s_data, p_detail=p_det)
                    parsed_player_metrics.append((p_name, team_ctx, m))
                    lines.append(self._format_player_metrics_line(p_name, team_ctx, m))

                if intent_name == "PLAYER_COMPARISON" and len(parsed_player_metrics) >= 2:
                    p1_info, p2_info = parsed_player_metrics[0], parsed_player_metrics[1]
                    comp_lines = self._precompute_deterministic_comparisons(p1_info[2], p2_info[2])
                    if comp_lines:
                        lines.append("VERIFIED DETERMINISTIC COMPARISONS (Pre-computed in Python — do not recalculate or reverse):")
                        lines.extend(comp_lines)
            elif home_players or away_players:
                p_slice = 3
                hp_str = f"{home}: " + ", ".join(home_players[:p_slice]) if home_players else ""
                ap_str = f"{away}: " + ", ".join(away_players[:p_slice]) if away_players else ""
                sep = " | " if (hp_str and ap_str) else ""
                lines.append(f"Rated Starters: {hp_str}{sep}{ap_str}")

            if goal_events:
                lines.append("Verified Goals: " + "; ".join(goal_events))
            if home_shots and away_shots:
                sot_h = f" ({home_sot} on target)" if home_sot else ""
                sot_a = f" ({away_sot} on target)" if away_sot else ""
                lines.append(f"Team Shots: {home} {home_shots}{sot_h} | {away} {away_shots}{sot_a}")
            return "\n".join(lines)

        if is_formation_query:
            target_team = None
            if home.lower() in q_lower:
                target_team = home
            elif away.lower() in q_lower:
                target_team = away

            lines = [f"{score} | {formations}"]
            for it in items:
                if it.category in ["formation", "tactical"] and "Verified Starting XI" in it.metric:
                    if target_team:
                        if target_team in it.metric:
                            lines.append(f"{it.metric}: {it.value}")
                    else:
                        lines.append(f"{it.metric}: {it.value}")
            if home_players or away_players:
                if target_team == home and home_players:
                    lines.append(f"Key Starters ({home}): " + ", ".join(home_players[:2]))
                elif target_team == away and away_players:
                    lines.append(f"Key Starters ({away}): " + ", ".join(away_players[:2]))
                elif not target_team:
                    hp_str = f"{home}: " + ", ".join(home_players[:2]) if home_players else ""
                    ap_str = f"{away}: " + ", ".join(away_players[:2]) if away_players else ""
                    lines.append(f"Key Starters: {hp_str} | {ap_str}")
            return "\n".join(lines)

        # Standard tactical evidence assembly
        lines = []
        if score and formations:
            lines.append(f"{score} | {formations}")
        elif score:
            lines.append(score)
        elif formations:
            lines.append(formations)

        if home_shots and away_shots:
            sot_h = f" ({home_sot} on target)" if home_sot else ""
            sot_a = f" ({away_sot} on target)" if away_sot else ""
            lines.append(f"Team Shots: {home} took {home_shots} shots{sot_h} | {away} took {away_shots} shots{sot_a}")

        if home_tilt is not None and away_tilt is not None:
            tilt_diff = abs(home_tilt - away_tilt)
            dom_team = home if home_tilt > away_tilt else away
            lines.append(f"Territory: Field Tilt {home} {home_tilt:.1f}% vs {away} {away_tilt:.1f}% ({dom_team} +{tilt_diff:.1f}%)")

        if home_ppda is not None and away_ppda is not None:
            if home_ppda > 0 and away_ppda > 0:
                diff_pct = abs(away_ppda - home_ppda) / min(home_ppda, away_ppda) * 100
                higher_team = away if away_ppda > home_ppda else home
                lower_team = home if away_ppda > home_ppda else away
                lines.append(f"Pressing (PPDA): {home} {home_ppda:.2f} vs {away} {away_ppda:.2f} ({higher_team} allowed +{diff_pct:.1f}% passes/def action, lower pressing than {lower_team})")
            else:
                lines.append(f"Pressing (PPDA): {home} {home_ppda:.2f} vs {away} {away_ppda:.2f}")

        if home_players or away_players:
            p_slice = 2
            hp_str = f"{home}: " + ", ".join(home_players[:p_slice]) if home_players else ""
            ap_str = f"{away}: " + ", ".join(away_players[:p_slice]) if away_players else ""
            sep = " | " if (hp_str and ap_str) else ""
            lines.append(f"Rated Starters: {hp_str}{sep}{ap_str}")

        if goal_events:
            lines.append("Verified Goals: " + "; ".join(goal_events))

        return "\n".join(lines)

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
