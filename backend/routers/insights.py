"""
CiviqAI Insights Router
Full report generation endpoint.
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import structlog
import asyncio
import json

from models.schemas import InsightRequest, InsightReport, UseCase, Language
from agents.insight_agent import insight_agent
from agents.data_agent import data_agent
from services.bigquery_service import bigquery_service

logger = structlog.get_logger()
router = APIRouter(prefix="/api/insights", tags=["Insights"])


@router.post("/generate")
async def generate_insight(request: InsightRequest):
    """Generate a full AI insight report for a use case."""
    async def event_generator():
        try:
            # Step 1: Planning
            yield f'data: {json.dumps({"type": "progress", "message": "Planning data retrieval strategy for " + request.use_case.value + "..."})}\n\n'
            await asyncio.sleep(0.1) # Small delay to ensure event is sent
            
            # Step 2: Parallel data fetch
            yield f'data: {json.dumps({"type": "progress", "message": "Fetching general metrics and historical events concurrently..."})}\n\n'
            
            t1 = data_agent.execute(
                natural_language=f"Get latest data and metrics for {request.use_case.value} analysis in {request.region}",
                use_case=request.use_case.value,
                max_rows=30,
            )
            t2 = data_agent.execute(
                natural_language=f"Get recent significant events or news regarding {request.use_case.value} in {request.region}",
                use_case=request.use_case.value,
                max_rows=30,
            )
            
            r1, r2 = await asyncio.gather(t1, t2)
            all_rows = r1.rows + r2.rows
            
            # Step 3: Synthesis
            yield f'data: {json.dumps({"type": "progress", "message": "Synthesizing AI report..."})}\n\n'
            
            report = await insight_agent.generate_full_report(
                use_case=request.use_case,
                region=request.region,
                time_range=request.time_range,
                language=request.language,
                data_rows=all_rows,
            )
            
            # Step 4: Result
            yield f'data: {json.dumps({"type": "result", "report": report.model_dump()})}\n\n'
        except Exception as e:
            logger.error("insight_generate_error", error=str(e))
            yield f'data: {json.dumps({"type": "error", "message": str(e)})}\n\n'
            
    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/use-cases")
async def list_use_cases():
    """List all available use cases."""
    return {
        "use_cases": [
            {
                "id": "disaster_response",
                "name": "Disaster Response",
                "icon": "🌊",
                "description": "Floods, typhoons, earthquakes, wildfire tracking",
                "datasets": ["NOAA GSOD", "GDELT Events"],
            },
            {
                "id": "healthcare",
                "name": "Healthcare Intelligence",
                "icon": "🏥",
                "description": "Disease outbreaks, hospital capacity, vaccination rates",
                "datasets": ["COVID-19 Open Data", "World Bank Health"],
            },
            {
                "id": "energy",
                "name": "Energy Optimization",
                "icon": "⚡",
                "description": "Grid load balancing, renewable energy, efficiency",
                "datasets": ["World Bank Energy", "EIA Statistics"],
            },
            {
                "id": "public_safety",
                "name": "Public Safety",
                "icon": "🛡️",
                "description": "Crime patterns, emergency response, risk mapping",
                "datasets": ["GDELT Database", "UNODC"],
            },
            {
                "id": "environment",
                "name": "Environmental Monitoring",
                "icon": "🌱",
                "description": "Air quality, climate risk, pollution sources",
                "datasets": ["OpenAQ Global", "NASA EARTHDATA"],
            },
            {
                "id": "education",
                "name": "Education Intelligence",
                "icon": "📚",
                "description": "Dropout risk, school performance, resource gaps",
                "datasets": ["World Bank Education", "UNESCO"],
            },
            {
                "id": "urban_mobility",
                "name": "Urban Mobility",
                "icon": "🚦",
                "description": "Traffic optimization, public transit, congestion",
                "datasets": ["OpenStreetMap", "GTFS Transit"],
            },
            {
                "id": "food_security",
                "name": "Food Security",
                "icon": "🌾",
                "description": "Crop yields, supply chains, price volatility",
                "datasets": ["World Bank Agriculture", "FAO FAOSTAT"],
            },
        ]
    }


@router.get("/metrics/{use_case}")
async def get_use_case_metrics(use_case: str):
    """Get live metrics for a use case."""
    try:
        use_case_enum = UseCase(use_case)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid use case: {use_case}")
    metrics = await data_agent.get_summary_metrics(use_case)
    return {"use_case": use_case, "metrics": metrics}
