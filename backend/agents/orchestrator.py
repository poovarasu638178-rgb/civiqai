"""
CiviqAI OrchestratorAgent
Routes user queries to the appropriate agents and composes responses.
"""
import json
import uuid
from typing import AsyncIterator, Optional, List, Dict, Any
import structlog

from services.gemini_service import gemini_service
from agents.data_agent import data_agent
from agents.analysis_agent import analysis_agent
from agents.insight_agent import insight_agent
from models.schemas import ChatRequest, StreamChunk, ChatResponseData, DataPoint, MapMarker

logger = structlog.get_logger()


ROUTING_PROMPT = """You are CiviqAI's query router. Analyze the user's query and determine the best response strategy.

Query: {query}
Use case: {use_case}

Respond with JSON:
{{
  "needs_data": true/false,  // Should we fetch BigQuery data?
  "needs_map": true/false,   // Should we include a map visualization?
  "data_query": "SQL or NL description of needed data",
  "analysis_type": "timeseries|comparison|summary|forecast",
  "response_tone": "urgent|analytical|informational|advisory"
}}
"""

USE_CASE_MAP_DATA = {
    "disaster_response": [
        {"lat": 13.7563, "lng": 100.5018, "label": "Bangkok Flood Zone", "severity": "high", "value": 78.5},
        {"lat": 14.5995, "lng": 120.9842, "label": "Manila Typhoon Path", "severity": "critical", "value": 95.2},
        {"lat": 22.3964, "lng": 114.1095, "label": "Hong Kong Storm", "severity": "medium", "value": 54.1},
        {"lat": 3.1390, "lng": 101.6869, "label": "KL Heavy Rain", "severity": "medium", "value": 61.3},
    ],
    "healthcare": [
        {"lat": 28.6139, "lng": 77.2090, "label": "Delhi - Outbreak Risk", "severity": "high", "value": 82.4},
        {"lat": 19.0760, "lng": 72.8777, "label": "Mumbai - Hospital Capacity", "severity": "medium", "value": 73.1},
        {"lat": -6.2088, "lng": 106.8456, "label": "Jakarta - Disease Cluster", "severity": "high", "value": 78.9},
        {"lat": 35.6762, "lng": 139.6503, "label": "Tokyo - Low Risk", "severity": "low", "value": 12.3},
    ],
    "environment": [
        {"lat": 28.6139, "lng": 77.2090, "label": "Delhi PM2.5: 145", "severity": "critical", "value": 145},
        {"lat": 39.9042, "lng": 116.4074, "label": "Beijing PM2.5: 98", "severity": "high", "value": 98},
        {"lat": -6.2088, "lng": 106.8456, "label": "Jakarta PM2.5: 82", "severity": "high", "value": 82},
        {"lat": 19.0760, "lng": 72.8777, "label": "Mumbai PM2.5: 68", "severity": "medium", "value": 68},
        {"lat": 35.6762, "lng": 139.6503, "label": "Tokyo PM2.5: 22", "severity": "low", "value": 22},
    ],
}


class OrchestratorAgent:
    """
    Master orchestrator that coordinates all agents.
    Routes queries → fetches data → runs analysis → streams narrative.
    """

    async def process_stream(
        self,
        request: ChatRequest,
    ) -> AsyncIterator[str]:
        """
        Full pipeline: route → data → analyze → stream insight.
        Yields SSE-formatted JSON chunks.
        """
        session_id = request.session_id
        use_case = request.use_case.value if request.use_case else None

        import asyncio

        # Phase 1 & 2: Fetch metrics and optionally BQ data in parallel
        async def fetch_metrics():
            try:
                return await data_agent.get_summary_metrics(use_case or "healthcare")
            except Exception:
                return []
                
        async def fetch_bq_data():
            if request.include_data and use_case:
                try:
                    result = await data_agent.execute(
                        natural_language=request.message,
                        use_case=use_case,
                        max_rows=50,
                    )
                    return result.rows, result.sql
                except Exception as e:
                    logger.warning("bq_fetch_failed", error=str(e))
            return [], None
            
        metrics_task = asyncio.create_task(fetch_metrics())
        bq_data_task = asyncio.create_task(fetch_bq_data())
        
        metrics, (bq_data, sql_query) = await asyncio.gather(metrics_task, bq_data_task)

        # Phase 3: Analyze data
        analysis = {}
        chart_data = None
        if bq_data:
            chart_data = analysis_agent.generate_chart_data(bq_data, use_case or "general", request.message)
            if chart_data is None:
                chart_data = analysis_agent.generate_time_series_chart(use_case or "healthcare")
            analysis = analysis_agent.analyze_timeseries(
                bq_data,
                value_col=list(bq_data[0].keys())[-1] if bq_data else "value",
            )
        else:
            chart_data = analysis_agent.generate_time_series_chart(use_case or "healthcare")

        # Phase 4: Build data payload
        map_markers = None
        if request.include_map and use_case:
            raw_markers = USE_CASE_MAP_DATA.get(use_case, [])
            map_markers = [MapMarker(**m) for m in raw_markers]

        metric_models = [DataPoint(**m) for m in metrics[:4]]

        from models.schemas import ChartData
        chart_model = ChartData(**chart_data) if chart_data else None

        data_payload = ChatResponseData(
            metrics=metric_models,
            chart=chart_model,
            map_markers=map_markers,
            sql_query=sql_query,
            data_source="BigQuery Public Datasets",
        )

        # Yield data chunk first
        data_chunk = StreamChunk(
            type="data",
            data=data_payload,
            session_id=session_id,
        )
        yield f"data: {data_chunk.model_dump_json()}\n\n"

        # Phase 5: Stream narrative insight
        history = [{"role": m.role, "content": m.content} for m in (request.history or [])[-8:]]

        async for text_chunk in insight_agent.generate_streaming_insight(
            question=request.message,
            use_case=use_case,
            metrics=metrics,
            analysis=analysis,
            language=request.language.value,
            history=history,
        ):
            chunk = StreamChunk(
                type="text",
                content=text_chunk,
                session_id=session_id,
            )
            yield f"data: {chunk.model_dump_json()}\n\n"

        # Done signal
        done_chunk = StreamChunk(type="done", session_id=session_id)
        yield f"data: {done_chunk.model_dump_json()}\n\n"


# Singleton
orchestrator_agent = OrchestratorAgent()
