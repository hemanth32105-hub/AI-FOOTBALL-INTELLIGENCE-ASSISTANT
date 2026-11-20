import os
import json
import uuid
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone

from backend.app.core.config import settings
from backend.app.schemas.ai import (
    AIChatMessage,
    AIConversationDetail,
    AIConversationSummary,
    EvidenceItem,
    CoachingCitation,
)

logger = logging.getLogger(__name__)

CONVERSATIONS_DIR = settings.data_processed_dir / "conversations"


def _parse_dt(dt_val: Any) -> datetime:
    if isinstance(dt_val, datetime):
        return dt_val if dt_val.tzinfo else dt_val.replace(tzinfo=timezone.utc)
    dt = datetime.fromisoformat(str(dt_val))
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


class ConversationService:
    def __init__(self, storage_dir: Path = CONVERSATIONS_DIR):
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)

    def _file_path(self, conversation_id: str) -> Path:
        return self.storage_dir / f"{conversation_id}.json"

    def create_conversation(
        self, match_id: int, initial_title: Optional[str] = None
    ) -> AIConversationDetail:
        conversation_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        title = initial_title or f"Match {match_id} Analysis"

        detail = AIConversationDetail(
            conversation_id=conversation_id,
            match_id=match_id,
            title=title,
            messages=[],
            created_at=now,
            updated_at=now,
        )

        self._save(detail)
        return detail

    def get_conversation(self, conversation_id: str) -> Optional[AIConversationDetail]:
        path = self._file_path(conversation_id)
        if not path.exists():
            return None
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
                return AIConversationDetail.model_validate(data)
        except Exception as e:
            logger.error(f"Error reading conversation {conversation_id}: {e}")
            return None

    def list_conversations(
        self, match_id: Optional[int] = None
    ) -> List[AIConversationSummary]:
        summaries = []
        for path in self.storage_dir.glob("*.json"):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    c_match_id = data.get("match_id")
                    if match_id is not None and c_match_id != match_id:
                        continue
                    summaries.append(
                        AIConversationSummary(
                            conversation_id=data.get("conversation_id"),
                            match_id=c_match_id,
                            title=data.get("title", "Untitled Conversation"),
                            message_count=len(data.get("messages", [])),
                            created_at=_parse_dt(data.get("created_at")),
                            updated_at=_parse_dt(data.get("updated_at")),
                        )
                    )
            except Exception as e:
                logger.warning(f"Error parsing conversation file {path}: {e}")

        # Sort by updated_at descending
        summaries.sort(key=lambda s: s.updated_at, reverse=True)
        return summaries

    def add_message(self, conversation_id: str, message: AIChatMessage) -> None:
        detail = self.get_conversation(conversation_id)
        if not detail:
            return

        detail.messages.append(message)
        detail.updated_at = datetime.now(timezone.utc)

        # Update title from first user message if default
        if len(detail.messages) == 1 and message.role == "user":
            snippet = message.content[:40].strip()
            if snippet:
                detail.title = snippet + ("..." if len(message.content) > 40 else "")

        self._save(detail)

    def delete_conversation(self, conversation_id: str) -> bool:
        path = self._file_path(conversation_id)
        if path.exists():
            try:
                path.unlink()
                return True
            except Exception as e:
                logger.error(f"Error deleting conversation {conversation_id}: {e}")
                return False
        return False

    def get_recent_history(
        self, conversation_id: str, limit: int = 6
    ) -> List[Dict[str, str]]:
        detail = self.get_conversation(conversation_id)
        if not detail or not detail.messages:
            return []
        recent = detail.messages[-limit:]
        return [{"role": m.role, "content": m.content} for m in recent]

    def _save(self, detail: AIConversationDetail) -> None:
        path = self._file_path(detail.conversation_id)
        try:
            with open(path, "w", encoding="utf-8") as f:
                f.write(detail.model_dump_json(indent=2))
        except Exception as e:
            logger.error(f"Error writing conversation {detail.conversation_id}: {e}")


conversation_service = ConversationService()
