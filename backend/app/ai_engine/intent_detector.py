import re
import unicodedata
from typing import Dict, Any, List, Optional, Tuple
from pydantic import BaseModel


def normalize_text(text: str) -> str:
    """Normalize text by lowercasing and stripping diacritics/accents."""
    if not text:
        return ""
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(c for c in nfkd if not unicodedata.combining(c)).lower()


DEFAULT_KNOWN_PLAYERS = [
    "Lionel Messi", "Kylian Mbappé", "Ángel Di María", "Nicolás Tagliafico",
    "Cristian Romero", "Rodrigo De Paul", "Alexis Mac Allister", "Enzo Fernandez",
    "Julián Álvarez", "Damián Martínez", "Hugo Lloris", "Raphaël Varane",
    "Jules Koundé", "Theo Hernández", "Adrien Rabiot", "Antoine Griezmann",
    "Olivier Giroud", "Ousmane Dembélé", "Marcus Thuram", "Randal Kolo Muani",
    "Eduardo Camavinga", "Kingsley Coman", "Aurélien Tchouaméni",
    "Hakim Ziyech", "Achraf Hakimi", "Youssef En-Nesyri", "Sofyan Amrabat",
    "Alphonso Davies", "Jonathan David", "Luka Modrić", "Cristiano Ronaldo"
]


class DetectedIntent(BaseModel):
    intent: str
    confidence: float
    teams_mentioned: List[str]
    players_mentioned: List[str]
    minutes_mentioned: List[str]
    is_coaching_query: bool
    requires_structured_data: bool
    keywords: List[str]


INTENT_PATTERNS = {
    "DATA_AVAILABILITY": [
        r"\b(?:data coverage|tracking data|missing metrics?|confidence|unavailable|sample size|why is confidence|data limitation|limitation of statsbomb)\b",
        r"\bwhy is the rating confidence\b",
    ],
    "PLAYER_COMPARISON": [
        r"\b(?:compare|comparison|versus|vs\.?|against)\b.*\b(?:and|with)\b",
        r"\bwho was better\b",
        r"\bwho performed better\b",
    ],
    "PLAYER_ANALYSIS": [
        r"\b(?:individual players?|player ratings?|player performance|player stats?|player radar|per[- ]90|top players?|best players?|key players?|standout players?|which players stand out|evaluate (?:the )?(?:top )?players?)\b",
        r"\bhow did\s+([a-z\s]+)\s+play\b",
        r"\bwhat was\s+([a-z\s]+)('s)?\s+(rating|stats?|role)\b",
        r"\banalyze\s+player\s+([a-z\s]+)\b",
        r"\bevaluate (?:the )?(?:top )?(?:individual )?player ratings?\b",
    ],
    "FORMATION_RECOMMENDATION": [
        r"\b(?:best formation|recommended formation|suggest(?:ed)? formation|optimal formation|formation recommendation|lineup recommendation|best lineup|ideal formation|starting xi|formation with (?:the )?available players|formation with (?:the )?players available)\b",
        r"\bwhat is (?:the )?best formation\b",
        r"\bwhat formation should\b",
        r"\bwhich formation should\b",
        r"\b(?:recommend|suggest|propose|find|identify|determine)\b.{1,35}\b(?:suitable|best|optimal|ideal|effective)?\s*(?:formation|lineup|shape|system)\b",
        r"\b(?:best|optimal|ideal|most suitable)\s+(?:tactical\s+)?(?:shape|formation|system|lineup)\b",
        r"\b(?:recommend|suggest|propose)\s+(?:a\s+)?(?:lineup|playing system|tactical system)\b",
        r"\b(?:formation|lineup|shape|playing system)\b.{1,25}\b(?:recommendation|advice|choice)\b",
    ],
    "TACTICAL_ANALYSIS": [
        r"\b(?:tactics?|tactical|formation|shape|pass network|pressing|low block|high press|transition|territory|field tilt|pitch control|counter[- ]attack|defensive structure|defensive shape|attacking shape)\b",
        r"\bhow did\s+([a-z\s]+)\s+set up\b",
    ],
    "MINUTE_ANALYSIS": [
        r"\b(?:minute|chronolog\w+|momentum|timeline|turning point|stoppage|injury time|phase|half|period)\b",
        r"\bwhat happened (at|in|around)\s+(\d+|\d+\+\d+)\b",
        r"\b\d+['’]\b",
        r"\bfirst half\b|\bsecond half\b|\bextra time\b|\bpenalt\w+\b",
    ],
    "COACHING_RECOMMENDATION": [
        r"\b(?:coach|coaching|drill|training|session|youth|grassroots|advice|recommendation|pedagog\w+|principles?|gfcc|exercise)\b",
        r"\bhow (?:to|should a coach)\b",
        r"\bwhat coaching points?\b",
    ],
    "TEAM_ANALYSIS": [
        r"\b(?:possession|shots?|xg|passes?|fouls?|corners?|dominance|team stats?|team performance|head to head)\b",
        r"\bhow did (morocco|canada|argentina|france)\b",
    ],
    "GENERAL_MATCH_ANALYSIS": [
        r"\b(?:summary|overview|result|outcome|recap|what happened|review|general)\b",
        r"\btell me about the match\b",
    ],
}


class IntentDetector:
    def __init__(self):
        pass

    def detect(self, query: str, known_teams: Optional[List[str]] = None, known_players: Optional[List[str]] = None) -> DetectedIntent:
        text = query.lower().strip()
        
        # Detect teams
        teams_found = []
        if known_teams:
            for t in known_teams:
                if re.search(rf"\b{re.escape(t.lower())}\b", text):
                    teams_found.append(t)
        else:
            # Common defaults
            for t in ["Morocco", "Canada", "Argentina", "France", "Croatia", "Portugal", "Spain"]:
                if re.search(rf"\b{re.escape(t.lower())}\b", text):
                    teams_found.append(t)

        # Detect players
        players_found = []
        norm_text = normalize_text(text)
        candidate_players = list(known_players) if known_players else list(DEFAULT_KNOWN_PLAYERS)
        if known_players:
            for dp in DEFAULT_KNOWN_PLAYERS:
                if dp not in candidate_players:
                    candidate_players.append(dp)

        for p in candidate_players:
            p_norm = normalize_text(p)
            parts = [part for part in p_norm.split() if len(part) >= 4 and part not in ["van", "von", "del", "der", "dos", "san"]]
            matched = False
            if re.search(rf"\b{re.escape(p_norm)}\b", norm_text):
                matched = True
            else:
                for part in parts:
                    if re.search(rf"\b{re.escape(part)}\b", norm_text):
                        matched = True
                        break
            if matched and p not in players_found:
                players_found.append(p)

        # Detect minutes / time labels
        minutes_found = []
        min_matches = re.findall(r"\b(\d{1,3}(?:\+\d{1,2})?)(?:['’]|\s*min|\s*minute)?\b", text)
        for m in min_matches:
            if m.isdigit() and int(m) <= 130:
                minutes_found.append(f"{m}'")
            elif "+" in m:
                minutes_found.append(f"{m}'")

        # Intent scoring
        scores: Dict[str, float] = {k: 0.0 for k in INTENT_PATTERNS}
        matched_keywords = []

        # Check comparison first
        if len(players_found) >= 2 or re.search(r"\b(vs|versus|compare|comparison)\b", text):
            scores["PLAYER_COMPARISON"] += 3.0

        for intent, patterns in INTENT_PATTERNS.items():
            for pat in patterns:
                matches = re.findall(pat, text)
                if matches:
                    scores[intent] += 2.0
                    matched_keywords.append(intent.lower())

        if players_found and len(players_found) == 1 and scores["PLAYER_COMPARISON"] < 2.0:
            scores["PLAYER_ANALYSIS"] += 3.5

        if teams_found and not players_found:
            scores["TEAM_ANALYSIS"] += 1.5

        if minutes_found:
            scores["MINUTE_ANALYSIS"] += 2.0

        # Check coaching queries
        is_coaching = bool(
            re.search(r"\b(coach|coaching|grassroots|drill|exercise|youth|pedagog\w+|principle)\b", text)
        )
        if is_coaching:
            scores["COACHING_RECOMMENDATION"] += 3.0

        # Intent precedence and tie-breaking priority
        intent_priority = [
            "FORMATION_RECOMMENDATION",
            "PLAYER_COMPARISON",
            "PLAYER_ANALYSIS",
            "COACHING_RECOMMENDATION",
            "MINUTE_ANALYSIS",
            "TACTICAL_ANALYSIS",
            "TEAM_ANALYSIS",
            "DATA_AVAILABILITY",
            "GENERAL_MATCH_ANALYSIS",
        ]

        # Prioritize specific analysis intents over abstract data availability on ties
        if scores["PLAYER_ANALYSIS"] > 0 and scores["PLAYER_ANALYSIS"] >= scores["DATA_AVAILABILITY"]:
            scores["PLAYER_ANALYSIS"] += 0.5
        # Formation recommendation supersedes generic tactical analysis keywords when clearly requested
        if scores["FORMATION_RECOMMENDATION"] > 0:
            scores["FORMATION_RECOMMENDATION"] += max(1.0, scores["TACTICAL_ANALYSIS"] + 0.5)

        # Determine best intent using priority order for ties
        best_intent = "GENERAL_MATCH_ANALYSIS"
        best_score = 0.0
        for intent in intent_priority:
            score = scores.get(intent, 0.0)
            if score > best_score:
                best_score = score
                best_intent = intent

        confidence = min(1.0, 0.4 + (best_score * 0.15))

        return DetectedIntent(
            intent=best_intent,
            confidence=round(confidence, 2),
            teams_mentioned=teams_found,
            players_mentioned=players_found,
            minutes_mentioned=minutes_found,
            is_coaching_query=is_coaching or best_intent == "COACHING_RECOMMENDATION",
            requires_structured_data=best_intent not in ["COACHING_RECOMMENDATION"],
            keywords=list(set(matched_keywords)),
        )


intent_detector = IntentDetector()
