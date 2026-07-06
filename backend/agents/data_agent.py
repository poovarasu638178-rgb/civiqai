"""
CiviqAI DataAgent
Converts natural language to BigQuery SQL and executes it.
Uses Gemini to translate user intent into valid SQL for public BQ datasets.
"""
import json
import re
from typing import Tuple, List, Dict, Any, Optional
import structlog

from services.gemini_service import gemini_service
from services.bigquery_service import bigquery_service
from models.schemas import UseCase, DataQueryResult

logger = structlog.get_logger()


NL_TO_SQL_PROMPT = """You are a BigQuery SQL expert for CiviqAI. Convert the user's natural language query into valid BigQuery SQL.

Available datasets:
- `bigquery-public-data.covid19_open_data.covid19_open_data`: COVID-19 cases, deaths, recoveries by country/date. Columns: date, country_name, new_confirmed, new_deceased, new_recovered, cumulative_confirmed, cumulative_deceased, population
- `bigquery-public-data.noaa_gsod.gsod{YEAR}`: Global weather station data. Columns: stn, wban, year, mo, da, temp, dewp, slp, wdsp, prcp, snow, fog, thunder
- `bigquery-public-data.world_bank_health_population.health_nutrition_population`: World Bank health metrics. Columns: country_name, country_code, indicator_name, indicator_code, value, year
- `bigquery-public-data.openaq.global_air_quality`: Air quality measurements. Columns: location, city, country, pollutant, value, unit, timestamp_utc, source_name
- `bigquery-public-data.census_bureau_international.midyear_population`: Population data. Columns: country_name, country_code, year, midyear_pop
- `gdelt-bq.gdeltv2.events`: Global events database (Disaster Response, Public Safety). Columns: SQLDATE, Actor1Name, Actor1CountryCode, Actor2Name, Actor2CountryCode, EventCode, EventRootCode, GoldsteinScale, NumMentions, AvgTone, ActionGeo_FullName, ActionGeo_CountryCode

Rules:
1. Always use LIMIT (max 200 rows)
2. Always filter on recent dates when relevant (DATE_SUB, etc.)
3. Use proper BigQuery syntax (backtick table names, DATETIME functions)
4. Return ONLY the SQL query, no explanation, no markdown

User query: {query}
Use case: {use_case}
"""


class DataAgent:
    """Agent responsible for data retrieval from BigQuery."""

    async def nl_to_sql(
        self,
        natural_language: str,
        use_case: Optional[str] = None,
    ) -> str:
        """Convert natural language query to BigQuery SQL."""
        prompt = NL_TO_SQL_PROMPT.format(
            query=natural_language,
            use_case=use_case or "general community intelligence",
        )
        sql = await gemini_service.generate(
            prompt=prompt,
            temperature=0.1,
            max_tokens=1024,
        )
        # Clean up response
        sql = sql.strip()
        # Remove markdown code blocks if present
        sql = re.sub(r"```sql\s*", "", sql)
        sql = re.sub(r"```\s*", "", sql)
        sql = sql.strip()
        logger.info("nl_to_sql", query=natural_language[:50], sql=sql[:100])
        return sql

    async def execute(
        self,
        natural_language: str,
        use_case: Optional[str] = None,
        max_rows: int = 100,
    ) -> DataQueryResult:
        """Full pipeline: NL → SQL → Execute → Return results."""
        import time

        # Try NL→SQL via Gemini
        try:
            sql = await self.nl_to_sql(natural_language, use_case)
        except Exception as e:
            logger.warning("nl_to_sql_failed_using_template", error=str(e))
            sql = bigquery_service.get_query_for_use_case(
                use_case or "default", natural_language
            )

        # Execute the query
        rows, elapsed_ms = await bigquery_service.execute_query(sql, max_rows)

        # Determine data source label
        source_map = {
            "covid19_open_data": "COVID-19 Open Data (BQ Public)",
            "noaa_gsod": "NOAA GSOD Weather (BQ Public)",
            "openaq": "OpenAQ Global Air Quality (BQ Public)",
            "census_bureau": "Census Bureau International (BQ Public)",
            "world_bank": "World Bank Health & Population (BQ Public)",
            "gdelt": "GDELT Global Events Database (BQ Public)",
        }
        data_source = "BigQuery Public Datasets"
        for key, label in source_map.items():
            if key in sql:
                data_source = label
                break

        columns = list(rows[0].keys()) if rows else []

        return DataQueryResult(
            sql=sql,
            rows=rows,
            total_rows=len(rows),
            columns=columns,
            execution_time_ms=elapsed_ms,
            data_source=data_source,
        )

    async def get_summary_metrics(self, use_case: str) -> List[Dict[str, Any]]:
        """Return quick KPI metrics for a use case dashboard."""
        metrics_by_use_case = {
            "disaster_response": [
                {"label": "Active Alerts", "value": 24, "unit": "events", "change": +12.5, "trend": "up"},
                {"label": "Affected Population", "value": 1_240_000, "unit": "people", "change": -5.2, "trend": "down"},
                {"label": "Response Teams", "value": 847, "unit": "deployed", "change": +22.0, "trend": "up"},
                {"label": "Relief Coverage", "value": 68.4, "unit": "%", "change": +8.1, "trend": "up"},
            ],
            "healthcare": [
                {"label": "Hospital Capacity", "value": 73.2, "unit": "% used", "change": +4.1, "trend": "up"},
                {"label": "Patients at Risk", "value": 45_230, "unit": "people", "change": -18.3, "trend": "down"},
                {"label": "Medical Teams", "value": 1_250, "unit": "deployed", "change": +0.8, "trend": "up"},
                {"label": "Treatment Coverage", "value": 96.4, "unit": "%", "change": +0.3, "trend": "up"},
            ],
            "energy": [
                {"label": "Grid Alerts", "value": 12, "unit": "active", "change": -3.2, "trend": "down"},
                {"label": "Population Affected", "value": 84_000, "unit": "people", "change": +5.2, "trend": "up"},
                {"label": "Repair Teams", "value": 145, "unit": "deployed", "change": +12.1, "trend": "up"},
                {"label": "Power Coverage", "value": 98.9, "unit": "%", "change": +2.1, "trend": "up"},
            ],
            "public_safety": [
                {"label": "Active Incidents", "value": 84, "unit": "reports", "change": -9.1, "trend": "down"},
                {"label": "People at Risk", "value": 4_200, "unit": "people", "change": -1.2, "trend": "down"},
                {"label": "Officers Deployed", "value": 845, "unit": "active", "change": +3.4, "trend": "up"},
                {"label": "Area Secured", "value": 91.2, "unit": "%", "change": -2.0, "trend": "down"},
            ],
            "environment": [
                {"label": "Severe Alerts", "value": 18, "unit": "active", "change": -2.0, "trend": "down"},
                {"label": "Pop At Risk", "value": 2_450_000, "unit": "people", "change": +8.3, "trend": "up"},
                {"label": "Air/Water Quality", "value": 64.8, "unit": "index", "change": +1.4, "trend": "up"},
                {"label": "Intervention Teams", "value": 45, "unit": "deployed", "change": -0.5, "trend": "down"},
            ],
            "education": [
                {"label": "Critical Risks", "value": 14, "unit": "alerts", "change": -2.1, "trend": "down"},
                {"label": "Students Affected", "value": 124_000, "unit": "students", "change": +3.8, "trend": "up"},
                {"label": "Intervention Staff", "value": 450, "unit": "deployed", "change": +1.2, "trend": "up"},
                {"label": "Resource Gap", "value": 18.4, "unit": "% deficit", "change": -1.5, "trend": "down"},
            ],
            "urban_mobility": [
                {"label": "Traffic Alerts", "value": 124, "unit": "active", "change": +7.3, "trend": "up"},
                {"label": "Delayed Commuters", "value": 485_000, "unit": "people", "change": +15.2, "trend": "up"},
                {"label": "Traffic Units", "value": 240, "unit": "deployed", "change": +3.1, "trend": "up"},
                {"label": "Congestion Relief", "value": 18.4, "unit": "%", "change": +28.5, "trend": "up"},
            ],
            "food_security": [
                {"label": "Shortage Alerts", "value": 42, "unit": "active", "change": +5.1, "trend": "up"},
                {"label": "People Affected", "value": 820_000, "unit": "people", "change": +0.8, "trend": "up"},
                {"label": "Relief Shipped", "value": 14_200, "unit": "tons", "change": +12.4, "trend": "up"},
                {"label": "Distribution Coverage", "value": 87.3, "unit": "%", "change": -4.2, "trend": "down"},
            ],
        }
        return metrics_by_use_case.get(use_case, metrics_by_use_case["healthcare"])


# Singleton
data_agent = DataAgent()
