
from pydantic_settings import BaseSettings
from pydantic import Field
from typing import List, Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Swastha Setu"
    
    # Database
    MONGODB_URL: str = Field(..., alias="MONGODB_URI")  # Required from .env
    DATABASE_NAME: str = Field("swastha_setu", alias="DB_NAME")
    
    # Auth - REQUIRED from environment variables (no defaults for security)
    SECRET_KEY: str = Field(..., env="SECRET_KEY")  # Required, no default
    ACCESS_TOKEN_SECRET: str = Field(..., env="ACCESS_TOKEN_SECRET")  # Required, no default
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 1 day
    
    # Database from .env
    ACCESS_TOKEN_EXPIRY: str = "1d"
    REFRESH_TOKEN_SECRET: str = "medical-portal-refresh-secret-key-2024"
    REFRESH_TOKEN_EXPIRY: str = "10d"
    
    # Server
    PORT: int = 8001
    NODE_ENV: str = "development"

    # Web
    DEV_ORIGIN: str = "http://localhost:3000,http://localhost:5173,http://localhost:8000,http://localhost:8001,https://8ee98f82-707a-4ab5-a69c-0ca81157fad7.preview.emergentagent.com"
    PROD_ORIGIN: str = "https://8ee98f82-707a-4ab5-a69c-0ca81157fad7.preview.emergentagent.com"
    
    @property
    def CORS_ORIGINS(self) -> List[str]:
        """Get list of allowed CORS origins"""
        if self.NODE_ENV == "production":
            return self.PROD_ORIGIN.split(",")
        return self.DEV_ORIGIN.split(",")
    
    # Cloudinary Configuration
    CLOUDINARY_CLOUD_NAME: Optional[str] = Field(None, env="CLOUDINARY_CLOUD_NAME")
    CLOUDINARY_API_KEY: Optional[str] = Field(None, env="CLOUDINARY_API_KEY")
    CLOUDINARY_API_SECRET: Optional[str] = Field(None, env="CLOUDINARY_API_SECRET")
    
    # File Upload Settings
    MAX_FILE_SIZE_MB: int = Field(10, env="MAX_FILE_SIZE_MB")
    ALLOWED_IMAGE_TYPES: str = Field("jpg,jpeg,png,webp", env="ALLOWED_IMAGE_TYPES")
    ALLOWED_DOCUMENT_TYPES: str = Field("pdf,jpg,jpeg,png", env="ALLOWED_DOCUMENT_TYPES")
    
    # OpenAI
    OPENAI_API_KEY: Optional[str] = Field(None, env="OPENAI_API_KEY")

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
