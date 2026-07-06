"""
CiviqAI Chat Router
SSE streaming chat endpoint.
"""
import uuid
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import structlog

from models.schemas import ChatRequest
from agents.orchestrator import orchestrator_agent

logger = structlog.get_logger()
router = APIRouter(prefix="/api/chat", tags=["Chat"])


@router.post("/stream")
async def chat_stream(request: ChatRequest):
    """
    Synchronous chat endpoint (renamed from stream).
    """
    if not request.session_id:
        request.session_id = str(uuid.uuid4())

    try:
        # We now use the orchestrator's SSE stream which includes parallel BQ data fetching
        # and token-by-token streaming narrative.
        return StreamingResponse(
            orchestrator_agent.process_stream(request),
            media_type="text/event-stream"
        )
    except Exception as e:
        logger.error("chat_error", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/session/{session_id}")
async def get_session(session_id: str):
    """Get session info (stub for future session persistence)."""
    return {"session_id": session_id, "status": "active"}
