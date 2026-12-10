import os
import secrets
from dotenv import load_dotenv

# Load variables from .env file into environment
load_dotenv()

# Debug mode
DEBUG = os.getenv("FLASK_DEBUG", "False").strip().lower() in {"1", "true", "yes", "on"}

# Database configuration dictionary
DB_CONFIG = {
    "host":     os.getenv("DB_HOST", "localhost"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "user":     os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "hotel_booking"),
}

# Use a random per-process key only for local debug runs. Production must provide
# a stable secret so signed sessions and tokens cannot be forged or reset on restart.
SECRET_KEY = os.getenv("FLASK_SECRET_KEY")
if not DEBUG and (not SECRET_KEY or len(SECRET_KEY) < 32):
    raise RuntimeError(
        "Set FLASK_SECRET_KEY to a unique value of at least 32 characters "
        "when FLASK_DEBUG is disabled"
    )
if not SECRET_KEY:
    SECRET_KEY = secrets.token_urlsafe(48)

# Browser origins allowed to make credentialed cross-origin API requests.
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5000,http://127.0.0.1:5000",
    ).split(",")
    if origin.strip()
]

# Keep cookies usable for local HTTP development; enable Secure behind HTTPS.
SESSION_COOKIE_SECURE = os.getenv(
    "SESSION_COOKIE_SECURE",
    "false" if DEBUG else "true",
).strip().lower() in {"1", "true", "yes", "on"}
