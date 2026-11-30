from pydantic_settings import BaseSettings, SettingsConfigDict

# Configuration settings for the application, including database URL and environment file settings.

class Settings(BaseSettings):
    database_url: str

    model_config = SettingsConfigDict(
        env_file = ".env",
        env_file_encoding = "utf-8",
        extra="ignore"
    )
settings = Settings()