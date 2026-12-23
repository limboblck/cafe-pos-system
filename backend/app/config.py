from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql://cafe_user:cafe_secret_pass@cafe_db:5432/cafe_pos_db"
    jwt_secret: str = "change_this_to_a_long_random_secret"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 720
    seed_admin_email: str = "admin@cafe.local"
    seed_admin_password: str = "ChangeMe123!"
    cors_origins: str = "http://localhost:5175,http://127.0.0.1:5175"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
