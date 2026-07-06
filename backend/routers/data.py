"""
CiviqAI Data Router
BigQuery query execution and data exploration endpoints.
"""
from fastapi import APIRouter, HTTPException, Query
import structlog

from models.schemas import DataQuery, DataQueryResult
from agents.data_agent import data_agent
from services.bigquery_service import bigquery_service

logger = structlog.get_logger()
router = APIRouter(prefix="/api/data", tags=["Data"])


@router.post("/query", response_model=DataQueryResult)
async def execute_query(query: DataQuery):
    """Execute a natural language → BigQuery query."""
    try:
        result = await data_agent.execute(
            natural_language=query.natural_language,
            use_case=query.use_case.value if query.use_case else None,
            max_rows=query.max_rows,
        )
        return result
    except Exception as e:
        logger.error("data_query_error", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/datasets")
async def list_datasets():
    """List all connected BigQuery public datasets."""
    return {
        "datasets": [
            {
                "id": "bigquery-public-data.covid19_open_data",
                "name": "COVID-19 Open Data",
                "use_cases": ["healthcare"],
                "rows": "~500M",
                "updated": "daily",
            },
            {
                "id": "bigquery-public-data.noaa_gsod",
                "name": "NOAA Global Surface Summary of Day",
                "use_cases": ["disaster_response", "energy"],
                "rows": "~1B",
                "updated": "daily",
            },
            {
                "id": "bigquery-public-data.world_bank_health_population",
                "name": "World Bank Health & Population",
                "use_cases": ["healthcare", "education", "food_security"],
                "rows": "~5M",
                "updated": "annual",
            },
            {
                "id": "bigquery-public-data.census_bureau_international",
                "name": "Census Bureau International",
                "use_cases": ["urban_mobility", "food_security"],
                "rows": "~1M",
                "updated": "annual",
            },
            {
                "id": "bigquery-public-data.gdelt_views.gdelt_master_table",
                "name": "GDELT Global Events",
                "use_cases": ["public_safety", "disaster_response"],
                "rows": "~500M",
                "updated": "15min",
            },
            {
                "id": "bigquery-public-data.openaq.global_air_quality",
                "name": "OpenAQ Global Air Quality",
                "use_cases": ["environment"],
                "rows": "~300M",
                "updated": "hourly",
            },
        ]
    }


@router.get("/preview/{dataset_key}")
async def preview_dataset(
    dataset_key: str,
    limit: int = Query(default=10, le=50),
):
    """Preview sample rows from a dataset."""
    dataset_queries = {
        "covid": "SELECT date, country_name, new_confirmed, new_deceased, cumulative_confirmed FROM `bigquery-public-data.covid19_open_data.covid19_open_data` WHERE date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY) ORDER BY date DESC LIMIT {limit}",
        "weather": "SELECT stn, year, mo, da, temp, prcp, wdsp FROM `bigquery-public-data.noaa_gsod.gsod2024` LIMIT {limit}",
        "air_quality": "SELECT location, city, country, pollutant, value, unit FROM `bigquery-public-data.openaq.global_air_quality` WHERE pollutant = 'pm25' ORDER BY timestamp_utc DESC LIMIT {limit}",
        "population": "SELECT country_name, country_code, year, midyear_pop FROM `bigquery-public-data.census_bureau_international.midyear_population` ORDER BY midyear_pop DESC LIMIT {limit}",
    }
    sql = dataset_queries.get(dataset_key, dataset_queries["population"]).format(limit=limit)
    rows, elapsed = await bigquery_service.execute_query(sql, limit)
    return {
        "dataset": dataset_key,
        "rows": rows,
        "total": len(rows),
        "sql": sql,
        "elapsed_ms": elapsed,
    }
