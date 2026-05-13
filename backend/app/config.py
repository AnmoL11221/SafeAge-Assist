from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "SafeAge Assist API"
    version: str = "1.0.0"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://safeage:safeage_secret@postgres:5432/safeage"
    redis_url: str = "redis://redis:6379"
    qdrant_url: str = "http://qdrant:6333"

    secret_key: str = "super-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440  # 24 hours

    ollama_base_url: str = "http://ollama:11434"
    ollama_model: str = "llama3.2:3b"

    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"

    cors_origins: list[str] = ["http://localhost:3000", "http://frontend:3000"]

    # Health thresholds
    hr_low: int = 55
    hr_high: int = 100
    glucose_low: int = 70
    glucose_high: int = 130
    spo2_low: int = 95
    bp_systolic_high: int = 140

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    return Settings()
