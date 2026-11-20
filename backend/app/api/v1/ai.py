import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from backend.app.schemas.ai import (
    AIStatusResponse,
    AIModelListResponse,
    AIModelSwitchRequest,
    AIConfigResponse,
    AIChatRequest,
    AIChatResponse,
    AIConversationSummary,
    AIConversationDetail,
    RAGReindexResponse,
)
from backend.app.ai_engine.ollama_client import ollama_client
from backend.app.ai_engine.coaching_rag import coaching_rag_service
from backend.app.ai_engine.ai_intelligence_service import ai_football_intelligence_service
from backend.app.ai_engine.conversation_service import conversation_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["AI Football Intelligence"])


@router.get("/status", response_model=AIStatusResponse)
async def get_ai_status():
    """Get AI service status including Ollama connectivity and RAG status."""
    return await ai_football_intelligence_service.get_system_status()


@router.get("/models", response_model=AIModelListResponse)
async def list_ai_models():
    """List available local Ollama models and the active model."""
    models = await ollama_client.list_models()
    active = await ollama_client.ensure_active_model()
    return AIModelListResponse(models=models, active_model=active)


@router.get("/config", response_model=AIConfigResponse)
async def get_ai_config():
    """Get AI engine configuration settings."""
    active = await ollama_client.ensure_active_model()
    return AIConfigResponse(
        active_model=active,
        temperature=0.3,
        max_tokens=1500,
        system_prompt=ai_football_intelligence_service.default_system_prompt,
        rag_top_k=4,
        confidence_threshold=0.35,
    )


@router.put("/config/model", response_model=AIModelListResponse)
async def set_active_model(req: AIModelSwitchRequest):
    """Switch the active Ollama model."""
    models = await ollama_client.list_models()
    if models and req.model not in models:
        # Check partial match
        matched = next((m for m in models if m.startswith(req.model)), None)
        if not matched:
            raise HTTPException(
                status_code=400,
                detail=f"Model '{req.model}' is not available in local Ollama. Available: {models}",
            )
        ollama_client.active_model = matched
    else:
        ollama_client.active_model = req.model

    return AIModelListResponse(models=models, active_model=ollama_client.active_model)


@router.post("/chat", response_model=AIChatResponse)
async def chat_endpoint(request: AIChatRequest):
    """Process a football intelligence conversational prompt."""
    try:
        return await ai_football_intelligence_service.process_chat(request)
    except Exception as e:
        logger.error(f"Error in chat endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/stream")
async def chat_stream_endpoint(request: AIChatRequest):
    """Process a chat prompt with streaming token delivery."""
    async def event_generator():
        try:
            async for chunk in ai_football_intelligence_service.process_chat_stream(request):
                # Yield SSE chunk
                data = chunk.replace("\n", "\\n")
                yield f"data: {data}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            logger.error(f"Streaming error: {e}")
            yield f"data: [ERROR: {str(e)}]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/conversations", response_model=List[AIConversationSummary])
async def list_conversations(match_id: Optional[int] = Query(None)):
    """List recent conversation sessions, optionally filtered by match_id."""
    return conversation_service.list_conversations(match_id=match_id)


@router.get("/conversations/{conversation_id}", response_model=AIConversationDetail)
async def get_conversation(conversation_id: str):
    """Retrieve full history of a conversation session."""
    conv = conversation_service.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete a conversation session."""
    success = conversation_service.delete_conversation(conversation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found or could not be deleted")
    return {"status": "success", "conversation_id": conversation_id}


@router.post("/rag/reindex", response_model=RAGReindexResponse)
async def reindex_rag_documents():
    """Force reindexing of coaching documents into FAISS."""
    try:
        res = coaching_rag_service.index_documents(force=True)
        return RAGReindexResponse(
            status=res.get("status", "unknown"),
            documents_indexed=res.get("documents_indexed", 0),
            total_chunks=res.get("total_chunks", 0),
            duration_seconds=res.get("duration_seconds", 0.0),
            documents=res.get("documents", []),
        )
    except Exception as e:
        logger.error(f"Reindexing failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
