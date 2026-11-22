import os
from dotenv import load_dotenv

# Load variables from .env file into environment
load_dotenv()

# Database configuration dictionary
DB_CONFIG = {
    "host":     os.getenv("DB_HOST", "localhost"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "user":     os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "hotel_booking"),
}

# Flask secret key (used for sessions)
SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "dev-secret-key")

# Debug mode
DEBUG = os.getenv("FLASK_DEBUG", "True") == "True"
