"""
CiviqAI Actions Router
Recommendation generation and action tracking.
"""
from fastapi import APIRouter, HTTPException
from typing import List
import structlog

from models.schemas import RecommendationRequest, ActionItem
from agents.recommendation_agent import recommendation_agent

logger = structlog.get_logger()
router = APIRouter(prefix="/api/actions", tags=["Actions"])


@router.post("/recommend", response_model=List[ActionItem])
async def get_recommendations(request: RecommendationRequest):
    """Generate AI-powered action recommendations."""
    try:
        items = await recommendation_agent.generate(request)
        return items
    except Exception as e:
        logger.error("recommendation_error", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/use-case/{use_case}", response_model=List[ActionItem])
async def get_use_case_actions(use_case: str):
    """Get default recommendations for a use case."""
    from models.schemas import UseCase
    try:
        use_case_enum = UseCase(use_case)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid use case: {use_case}")

    request = RecommendationRequest(
        use_case=use_case_enum,
        context=f"General {use_case} situation requiring strategic recommendations",
        region="Global",
        budget_tier="medium",
    )
    items = await recommendation_agent.generate(request)
    return items
