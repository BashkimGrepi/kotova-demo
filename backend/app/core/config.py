from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Configuration settings for the application, including database URL and environment file settings.

class Settings(BaseSettings):
    database_url: str
    demo_mode: bool = False
    timezone: str
    cors_origins: list[str] = Field(default_factory=list)

    optimization_time_limit_seconds: float = Field(
        default=30.0,
        gt=0,
        allow_inf_nan=False
    )

    model_config = SettingsConfigDict(
        env_file = ".env",
        env_file_encoding = "utf-8",
        extra="ignore"
        
    )
settings = Settings()