"""
CiviqAI Backend Configuration
Loads settings from environment variables / .env file
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from typing import List
import os


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── App ──────────────────────────────────────────────────
    app_name: str = "CiviqAI"
    app_env: str = "development"
    app_secret_key: str = "dev-secret-key-change-in-production"
    log_level: str = "INFO"
    debug: bool = False

    # ── Gemini ───────────────────────────────────────────────
    gemini_api_key: str = Field(..., env="GEMINI_API_KEY")
    gemini_model: str = "gemini-flash-latest"
    gemini_max_tokens: int = 8192
    gemini_temperature: float = 0.3

    # ── Google Cloud / BigQuery ───────────────────────────────
    google_cloud_project: str = Field("", env="GOOGLE_CLOUD_PROJECT")
    google_application_credentials: str = Field("", env="GOOGLE_APPLICATION_CREDENTIALS")
    bq_location: str = "US"

    # ── CORS ─────────────────────────────────────────────────
    cors_origins: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    # ── BigQuery Datasets ─────────────────────────────────────
    bq_covid_dataset: str = "bigquery-public-data.covid19_open_data"
    bq_weather_dataset: str = "bigquery-public-data.noaa_gsod"
    bq_world_bank_dataset: str = "bigquery-public-data.world_bank_health_population"
    bq_census_dataset: str = "bigquery-public-data.census_bureau_international"
    bq_gdelt_dataset: str = "bigquery-public-data.gdelt_views"
    bq_air_quality_dataset: str = "bigquery-public-data.openaq"


# Singleton settings instance
settings = Settings()
