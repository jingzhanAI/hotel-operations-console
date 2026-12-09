"""Application settings, read from environment variables (or a local .env file)."""

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

MIN_JWT_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    database_url: str = "postgresql+psycopg://hotelops:change-me@localhost:5432/hotelops"
    # JSON list in the environment, e.g. CORS_ORIGINS='["http://localhost:8080"]'
    cors_origins: list[str] = ["http://localhost:8080"]

    # --- Authentication ---
    # Signing key for JWTs. Required to serve the API; checked at startup.
    # Generate one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: SecretStr | None = None
    jwt_algorithm: str = "HS256"
    # One hotel shift.
    access_token_minutes: int = 8 * 60
    # Send the session cookie over HTTPS only. Set true when served over HTTPS.
    cookie_secure: bool = False


settings = Settings()


def require_jwt_secret() -> str:
    """Return the JWT secret, failing loudly if it is missing or too short."""
    secret = settings.jwt_secret.get_secret_value() if settings.jwt_secret else ""
    if len(secret) < MIN_JWT_SECRET_LENGTH:
        raise RuntimeError(
            f"JWT_SECRET must be set to at least {MIN_JWT_SECRET_LENGTH} characters."
        )
    return secret
