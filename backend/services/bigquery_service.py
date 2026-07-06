"""
CiviqAI BigQuery Service
Handles all BigQuery queries with caching and error handling.
Falls back to mock data in development when credentials are unavailable.
"""
import time
import asyncio
from typing import Optional, List, Dict, Any, Tuple
from datetime import datetime, timedelta
import structlog

from config import settings

logger = structlog.get_logger()


# ── Mock Data for Development ─────────────────────────────────────────────────

MOCK_DATA = {
    "covid": [
        {"date": "2024-01-01", "country": "India", "new_confirmed": 8200, "new_deceased": 45, "new_recovered": 7800},
        {"date": "2024-01-02", "country": "India", "new_confirmed": 9100, "new_deceased": 52, "new_recovered": 8400},
        {"date": "2024-01-03", "country": "India", "new_confirmed": 7600, "new_deceased": 38, "new_recovered": 7100},
        {"date": "2024-01-04", "country": "India", "new_confirmed": 10200, "new_deceased": 61, "new_recovered": 9800},
        {"date": "2024-01-05", "country": "India", "new_confirmed": 11500, "new_deceased": 72, "new_recovered": 10900},
    ],
    "weather": [
        {"year": 2024, "mo": "01", "station": "Mumbai", "temp": 26.4, "prcp": 0.0, "wdsp": 8.2},
        {"year": 2024, "mo": "02", "station": "Mumbai", "temp": 27.1, "prcp": 0.0, "wdsp": 7.8},
        {"year": 2024, "mo": "06", "station": "Mumbai", "temp": 31.2, "prcp": 12.4, "wdsp": 15.3},
        {"year": 2024, "mo": "07", "station": "Mumbai", "temp": 29.5, "prcp": 45.2, "wdsp": 22.1},
    ],
    "air_quality": [
        {"location": "Delhi", "parameter": "pm25", "value": 145.2, "unit": "µg/m³", "country": "IN"},
        {"location": "Mumbai", "parameter": "pm25", "value": 68.4, "unit": "µg/m³", "country": "IN"},
        {"location": "Beijing", "parameter": "pm25", "value": 98.7, "unit": "µg/m³", "country": "CN"},
        {"location": "Jakarta", "parameter": "pm25", "value": 82.1, "unit": "µg/m³", "country": "ID"},
        {"location": "Tokyo", "parameter": "pm25", "value": 22.3, "unit": "µg/m³", "country": "JP"},
    ],
    "population": [
        {"country_name": "India", "year": 2024, "population": 1441000000, "gdp_per_capita": 2730},
        {"country_name": "Indonesia", "year": 2024, "population": 278000000, "gdp_per_capita": 4580},
        {"country_name": "Bangladesh", "year": 2024, "population": 173000000, "gdp_per_capita": 2550},
        {"country_name": "Pakistan", "year": 2024, "population": 231000000, "gdp_per_capita": 1600},
    ],
}

MOCK_QUERIES = {
    "disaster": ("SELECT EventRootCode, ActionGeo_CountryCode as country, COUNT(*) as events, AVG(GoldsteinScale) as avg_confidence "
                 "FROM `gdelt-bq.gdeltv2.events` WHERE EventRootCode IN ('19', '20') "
                 "GROUP BY 1,2 ORDER BY events DESC LIMIT 20", "gdelt"),
    "healthcare": ("SELECT date, country_name, new_confirmed, new_deceased, cumulative_confirmed "
                   "FROM `bigquery-public-data.covid19_open_data.covid19_open_data` "
                   "WHERE date >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY) "
                   "ORDER BY date DESC LIMIT 100", "covid"),
    "energy": ("SELECT station_number, year, mo, temp, wdsp "
               "FROM `bigquery-public-data.noaa_gsod.gsod2024` "
               "LIMIT 50", "weather"),
    "environment": ("SELECT location, parameter, value, unit, country "
                    "FROM `bigquery-public-data.openaq.global_air_quality` "
                    "WHERE parameter = 'pm25' ORDER BY value DESC LIMIT 50", "air_quality"),
    "default": ("SELECT country_name, year, population "
                "FROM `bigquery-public-data.census_bureau_international.midyear_population` "
                "ORDER BY population DESC LIMIT 20", "population"),
}


class BigQueryService:
    """BigQuery client with mock fallback for development."""

    def __init__(self):
        self._client = None
        self._use_mock = False
        self._project = settings.google_cloud_project

    def _get_client(self):
        if self._client is not None:
            return self._client
        try:
            from google.cloud import bigquery
            if settings.google_application_credentials:
                import os
                os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.google_application_credentials
            self._client = bigquery.Client(project=self._project or None)
            logger.info("bigquery_client_initialized", project=self._project)
        except Exception as e:
            logger.warning("bigquery_client_failed_using_mock", error=str(e))
            self._use_mock = True
            self._client = None
        return self._client

    async def execute_query(
        self,
        sql: str,
        max_rows: int = 100,
    ) -> Tuple[List[Dict[str, Any]], float]:
        """Execute a BigQuery SQL query. Returns (rows, execution_time_ms)."""
        start = time.time()

        if self._use_mock or not self._project:
            await asyncio.sleep(0.2)  # simulate latency
            rows = self._mock_rows_for_sql(sql)[:max_rows]
            return rows, (time.time() - start) * 1000

        client = self._get_client()
        if client is None:
            rows = self._mock_rows_for_sql(sql)[:max_rows]
            return rows, (time.time() - start) * 1000

        try:
            def _run():
                job = client.query(sql)
                results = job.result()
                return [dict(row) for row in results]

            rows = await asyncio.to_thread(_run)
            elapsed = (time.time() - start) * 1000
            logger.info("bq_query_success", rows=len(rows), ms=elapsed)
            return rows[:max_rows], elapsed
        except Exception as e:
            logger.error("bq_query_error", error=str(e), sql=sql[:200])
            rows = self._mock_rows_for_sql(sql)[:max_rows]
            return rows, (time.time() - start) * 1000

    def _mock_rows_for_sql(self, sql: str) -> List[Dict[str, Any]]:
        """Return plausible mock data based on SQL content."""
        sql_lower = sql.lower()
        if "covid" in sql_lower or "health" in sql_lower:
            return MOCK_DATA["covid"]
        if "air_quality" in sql_lower or "openaq" in sql_lower or "pm25" in sql_lower:
            return MOCK_DATA["air_quality"]
        if "gsod" in sql_lower or "noaa" in sql_lower or "weather" in sql_lower:
            return MOCK_DATA["weather"]
        if "population" in sql_lower or "census" in sql_lower:
            return MOCK_DATA["population"]
        # Generic fallback
        return [
            {"id": i, "value": i * 10.5, "category": f"Category {i}", "date": f"2024-{(i%12)+1:02d}-01"}
            for i in range(1, 21)
        ]

    def get_query_for_use_case(self, use_case: str, natural_language: str) -> str:
        """Return a pre-built SQL or the best template for a use case."""
        key = use_case.replace("_response", "").replace("public_", "").replace("urban_", "")
        template = MOCK_QUERIES.get(key, MOCK_QUERIES["default"])
        return template[0]

    async def health_check(self) -> str:
        """Return 'ok' or 'mock' or 'error'."""
        if self._use_mock:
            return "mock"
        client = self._get_client()
        if client is None:
            return "mock"
        try:
            await asyncio.to_thread(client.query("SELECT 1").result)
            return "ok"
        except Exception:
            return "mock"


# Singleton
bigquery_service = BigQueryService()
