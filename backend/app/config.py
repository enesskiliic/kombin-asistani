import os


class Settings:
    database_url = os.getenv("DATABASE_URL", "postgresql://moda:moda@localhost:5432/moda")
    storage = os.getenv("STORAGE", "local")
    local_dir = os.getenv("LOCAL_UPLOAD_DIR", "local_uploads")
    s3_bucket = os.getenv("S3_BUCKET", "")
    aws_region = os.getenv("AWS_REGION", "eu-central-1")
    public_url = os.getenv("PUBLIC_URL", "http://localhost:8000").rstrip("/")
    cors_origins = [o for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o]
    session_days = 7
    max_upload_bytes = 10 * 1024 * 1024
    max_failed_logins = 5
    lock_minutes = 15


settings = Settings()
