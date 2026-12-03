from pathlib import Path
from pydantic import Field
from app.core.constants import HELSINKI_TIMEZONE, OPTIMIZATION_TIME_LIMIT_SECONDS
from pydantic_settings import BaseSettings, SettingsConfigDict

# Configuration settings for the application, including database URL and environment file settings.

BACKEND_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    database_url: str
    timezone: str = HELSINKI_TIMEZONE
    demo_mode: bool = False
    cors_origins: list[str] = Field(default_factory=list)

    optimization_time_limit_seconds: float = Field(
        default=OPTIMIZATION_TIME_LIMIT_SECONDS,
        gt=0,
        allow_inf_nan=False
    )

    model_config = SettingsConfigDict(
        env_file = ".env",
        env_file_encoding = "utf-8",
        extra="ignore"
        
    )
settings = Settings()