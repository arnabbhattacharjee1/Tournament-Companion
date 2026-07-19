import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    # App Settings
    app_name: str = "Tournament Companion"
    environment: str = Field(default="development", validation_alias="ENV")
    debug: bool = True
    port: int = 8080
    host: str = "0.0.0.0"

    # GCP Infrastructure
    gcp_project_id: str = Field(default="tournament-companion-502915", validation_alias="GCP_PROJECT_ID")
    firestore_database: str = Field(default="(default)", validation_alias="FIRESTORE_DATABASE")

    # Cloud Memorystore (Redis)
    redis_host: str = Field(default="localhost", validation_alias="REDIS_HOST")
    redis_port: int = Field(default=6379, validation_alias="REDIS_PORT")
    redis_password: str | None = Field(default=None, validation_alias="REDIS_PASSWORD")
    redis_ssl: bool = Field(default=False, validation_alias="REDIS_SSL")

    # Google Maps API
    google_maps_api_key: str = Field(default="", validation_alias="GOOGLE_MAPS_API_KEY")

    # Vertex AI Configuration
    vertex_location: str = Field(default="us-central1", validation_alias="VERTEX_LOCATION")
    vector_search_index_id: str = Field(default="", validation_alias="VERTEX_VECTOR_SEARCH_INDEX_ID")
    vector_search_endpoint_id: str = Field(default="", validation_alias="VERTEX_VECTOR_SEARCH_ENDPOINT_ID")

    # Local fallback toggle in case API keys or credentials are missing
    local_fallback_mode: bool = Field(default=True, validation_alias="LOCAL_FALLBACK_MODE")

    # Model Routing Settings
    model_translation: str = "gemini-2.5-flash"
    model_navigation: str = "gemini-3.5-flash"
    model_logistics: str = "gemini-3.5-pro"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
