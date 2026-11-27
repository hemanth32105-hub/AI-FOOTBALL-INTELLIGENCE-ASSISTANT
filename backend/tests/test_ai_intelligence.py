import os
import unittest
from datetime import datetime

from backend.app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    AIChatMessage,
    EvidenceItem,
    CoachingCitation,
    AIStatusResponse,
)
from backend.app.ai_engine.intent_detector import IntentDetector, intent_detector
from backend.app.ai_engine.coaching_rag import CoachingRAGService, coaching_rag_service
from backend.app.ai_engine.evidence_orchestrator import EvidenceOrchestrator, evidence_orchestrator
from backend.app.ai_engine.conversation_service import ConversationService, conversation_service
from backend.app.ai_engine.ollama_client import OllamaClient, ollama_client
from backend.app.ai_engine.ai_intelligence_service import (
    AIFootballIntelligenceService,
    ai_football_intelligence_service,
)


class TestAIFootballIntelligence(unittest.TestCase):
    MATCH_CANADA_MOROCCO = 3857276
    MATCH_ARGENTINA_FRANCE = 3869685

    # =========================================================================
    # 1. Intent Detection Tests
    # =========================================================================
    def test_01_intent_general_match_summary(self):
        query = "Give me an overview and recap of how this match ended."
        res = intent_detector.detect(query)
        self.assertEqual(res.intent, "GENERAL_MATCH_ANALYSIS")
        self.assertGreater(res.confidence, 0.4)

    def test_02_intent_team_analysis(self):
        query = "What was Morocco's possession percentage, total shots and field tilt?"
        res = intent_detector.detect(query, known_teams=["Canada", "Morocco"])
        self.assertIn(res.intent, ["TEAM_ANALYSIS", "TACTICAL_ANALYSIS"])
        self.assertIn("Morocco", res.teams_mentioned)

    def test_03_intent_player_analysis(self):
        query = "How did Hakim Ziyech perform and what was his rating?"
        res = intent_detector.detect(query, known_players=["Hakim Ziyech", "Achraf Hakimi"])
        self.assertEqual(res.intent, "PLAYER_ANALYSIS")
        self.assertIn("Hakim Ziyech", res.players_mentioned)

    def test_04_intent_player_comparison(self):
        query = "Compare Lionel Messi and Kylian Mbappe in the final."
        res = intent_detector.detect(query, known_players=["Lionel Messi", "Kylian Mbappé"])
        self.assertEqual(res.intent, "PLAYER_COMPARISON")

    def test_05_intent_tactical_analysis(self):
        query = "Analyze Canada's formation, high pressing triggers, and defensive shape."
        res = intent_detector.detect(query, known_teams=["Canada"])
        self.assertEqual(res.intent, "TACTICAL_ANALYSIS")
        self.assertIn("Canada", res.teams_mentioned)

    def test_06_intent_minute_analysis(self):
        query = "What happened in stoppage time around 45+2' and what was the momentum shift?"
        res = intent_detector.detect(query)
        self.assertEqual(res.intent, "MINUTE_ANALYSIS")
        self.assertIn("45+2'", res.minutes_mentioned)

    def test_07_intent_coaching_recommendation(self):
        query = "What drills and coaching points from the GFCC course should a youth coach teach for first attacker?"
        res = intent_detector.detect(query)
        self.assertTrue(res.is_coaching_query)
        self.assertEqual(res.intent, "COACHING_RECOMMENDATION")

    def test_08_intent_data_availability(self):
        query = "Why is the rating confidence only PARTIAL and what tracking data is unavailable?"
        res = intent_detector.detect(query)
        self.assertEqual(res.intent, "DATA_AVAILABILITY")

    # =========================================================================
    # 2. Coaching Knowledge RAG Tests
    # =========================================================================
    def test_09_rag_indexing_status(self):
        status = coaching_rag_service.get_status()
        self.assertTrue(status.get("indexed"))
        self.assertGreater(status.get("chunk_count", 0), 10)
        self.assertIn("gfcc-part-2.pdf", status.get("documents", []))

    def test_10_rag_semantic_search(self):
        query = "first attacker and passing technique in youth training"
        citations = coaching_rag_service.search(query, top_k=3, min_score=0.05)
        self.assertGreater(len(citations), 0)
        top = citations[0]
        self.assertEqual(top.document_name, "gfcc-part-2.pdf")
        self.assertIsNotNone(top.page_number)
        self.assertGreater(top.similarity_score, 0.05)
        self.assertTrue(len(top.excerpt) > 20)

    # =========================================================================
    # 3. Evidence Orchestrator & Grounding Tests (Strict Match Isolation)
    # =========================================================================
    def test_11_evidence_morocco_canada(self):
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_CANADA_MOROCCO)
        self.assertEqual(evidence["home_team"], "Canada")
        self.assertEqual(evidence["away_team"], "Morocco")
        self.assertGreater(len(evidence["evidence_items"]), 10)
        
        md = evidence["markdown_context"]
        self.assertIn("Canada 1 - 2 Morocco", md)
        self.assertIn("FIFA World Cup", md)
        self.assertIn("4-4-1-1", md)  # Canada formation
        self.assertIn("4-3-3", md)    # Morocco formation
        self.assertIn("Hakim Ziyech", md)
        self.assertIn("Youssef En-Nesyri", md)
        self.assertIn("4'", md)
        self.assertIn("23'", md)
        self.assertIn("45+2'", md)

    def test_12_evidence_argentina_france_isolation(self):
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_ARGENTINA_FRANCE)
        self.assertEqual(evidence["home_team"], "Argentina")
        self.assertEqual(evidence["away_team"], "France")
        
        md = evidence["markdown_context"]
        self.assertIn("Argentina 3 - 3 France", md)
        self.assertIn("Lionel Andrés Messi", md)
        self.assertIn("Penalty Shootout", md)
        # Strict isolation: Canada and Morocco must not appear in Argentina vs France context
        self.assertNotIn("Canada", md)
        self.assertNotIn("Morocco", md)

    # =========================================================================
    # 4. Conversation Service Tests
    # =========================================================================
    def test_13_conversation_lifecycle(self):
        conv = conversation_service.create_conversation(
            match_id=self.MATCH_CANADA_MOROCCO, initial_title="Tactical Breakdown"
        )
        c_id = conv.conversation_id
        self.assertIsNotNone(c_id)
        self.assertEqual(conv.match_id, self.MATCH_CANADA_MOROCCO)

        # Add user message
        msg1 = AIChatMessage(id="msg-1", role="user", content="How did Morocco play?")
        conversation_service.add_message(c_id, msg1)

        # Add assistant message
        msg2 = AIChatMessage(id="msg-2", role="assistant", content="Morocco used a 4-3-3 low block.")
        conversation_service.add_message(c_id, msg2)

        # Retrieve conversation
        retrieved = conversation_service.get_conversation(c_id)
        self.assertIsNotNone(retrieved)
        self.assertEqual(len(retrieved.messages), 2)
        self.assertEqual(retrieved.messages[0].content, "How did Morocco play?")

        # List conversations
        summaries = conversation_service.list_conversations(match_id=self.MATCH_CANADA_MOROCCO)
        found = any(s.conversation_id == c_id for s in summaries)
        self.assertTrue(found)

        # Delete conversation
        deleted = conversation_service.delete_conversation(c_id)
        self.assertTrue(deleted)
        self.assertIsNone(conversation_service.get_conversation(c_id))

    # =========================================================================
    # 5. Ollama Client Configuration Tests
    # =========================================================================
    def test_14_ollama_client_switching(self):
        client = OllamaClient(default_model="mistral:latest")
        self.assertEqual(client.active_model, "mistral:latest")
        client.active_model = "llama2:latest"
        self.assertEqual(client.active_model, "llama2:latest")

    # =========================================================================
    # 6. Fallback Response Generation Tests
    # =========================================================================
    def test_15_deterministic_offline_fallback(self):
        intent = intent_detector.detect("What were the match statistics?")
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_CANADA_MOROCCO)
        citations = coaching_rag_service.search("tactics", top_k=2)

        fallback = ai_football_intelligence_service._build_offline_fallback(
            query="What were the match statistics?",
            intent=intent,
            evidence=evidence,
            citations=citations,
        )
        self.assertIn("Canada vs Morocco", fallback)
        self.assertIn("MATCH CONTEXT", fallback)
        self.assertIn("TEAM STATISTICS", fallback)
        self.assertIn("FORMATIONS & SHAPE", fallback)

    # =========================================================================
    # 7. Phase 35 Player Evidence & Chronology Regression Tests
    # =========================================================================
    def test_16_intent_player_extraction_without_known_players(self):
        """Verify Messi and Mbappé are extracted without known_players across spellings."""
        q1 = "Compare Lionel Messi and Kylian Mbappe in the final."
        res1 = intent_detector.detect(q1)
        self.assertEqual(res1.intent, "PLAYER_COMPARISON")
        p1_lower = [p.lower() for p in res1.players_mentioned]
        self.assertTrue(any("messi" in p for p in p1_lower), f"Messi missing from {res1.players_mentioned}")
        self.assertTrue(any("mbapp" in p for p in p1_lower), f"Mbappé missing from {res1.players_mentioned}")

        q2 = "How did Lionel Messi and Kylian Mbappé perform?"
        res2 = intent_detector.detect(q2)
        p2_lower = [p.lower() for p in res2.players_mentioned]
        self.assertTrue(any("messi" in p for p in p2_lower), f"Messi missing from {res2.players_mentioned}")
        self.assertTrue(any("mbapp" in p for p in p2_lower), f"Mbappé missing from {res2.players_mentioned}")

    def test_17_evidence_orchestrator_fetches_named_players(self):
        """Verify Messi ID 5503 and Mbappé ID 3009 stats are attached to evidence."""
        intent = intent_detector.detect("Compare Lionel Messi and Kylian Mbappe in the final.")
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_ARGENTINA_FRANCE, detected_intent=intent)
        items = evidence.get("evidence_items", [])
        player_metrics = [it.metric for it in items if it.category == "player_stats"]

        self.assertTrue(any("Messi" in m for m in player_metrics), "Messi metrics not in evidence items")
        self.assertTrue(any("Mbapp" in m for m in player_metrics), "Mbappé metrics not in evidence items")

        has_shots = any("Shots" in m for m in player_metrics)
        has_passes = any("Passes" in m for m in player_metrics)
        has_goals = any("Goals" in m for m in player_metrics)
        self.assertTrue(has_shots, "Player shots metric missing from evidence")
        self.assertTrue(has_passes, "Player passes metric missing from evidence")
        self.assertTrue(has_goals, "Player goals metric missing from evidence")

    def test_18_chronology_captures_extra_time_and_penalties(self):
        """Verify chronology retrieves events past minute 71, extra time, and shootout."""
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_ARGENTINA_FRANCE)
        items = evidence.get("evidence_items", [])
        event_metrics = [it.metric for it in items if it.category == "minute_events"]
        event_contexts = [it.context or "" for it in items if it.category == "minute_events"]

        self.assertGreater(len(event_metrics), 15, "Chronology did not retrieve late-match events")
        all_text = " ".join(event_metrics) + " " + " ".join(event_contexts)
        self.assertIn("80'", all_text)
        self.assertIn("81'", all_text)
        self.assertIn("108'", all_text)
        self.assertIn("118'", all_text)
        self.assertTrue("PEN" in all_text or "Shootout" in all_text or "Penalty" in all_text)

    def test_19_condensed_prompt_includes_player_actions(self):
        """Verify individual goals, shots and completed passes are present in condensed prompt."""
        query = "Compare Lionel Messi and Kylian Mbappe in the final."
        intent = intent_detector.detect(query)
        evidence = evidence_orchestrator.get_match_evidence(self.MATCH_ARGENTINA_FRANCE, detected_intent=intent)
        condensed = ai_football_intelligence_service._condense_evidence_for_prompt(evidence, intent=intent, query=query)

        self.assertIn("Lionel", condensed)
        self.assertTrue("Mbappé" in condensed or "Mbappe" in condensed)
        self.assertIn("Shots", condensed)
        self.assertIn("Passes", condensed)
        self.assertIn("Goals", condensed)


if __name__ == "__main__":
    unittest.main()
