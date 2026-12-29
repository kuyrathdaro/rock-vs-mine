"""Settings. Everything deployment-specific comes from environment variables."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = BASE_DIR / "data" / "sonar_data.csv"
EXTRA_DATA_DIR = BASE_DIR / "data" / "extra"
MODEL_PATH = BASE_DIR / "models" / "sonar_model.joblib"

N_FEATURES = 60
DEMO_PER_CLASS = 8  # readings kept out of training, served by GET /sample
MAX_CSV_BYTES = 5 * 1024 * 1024
MAX_CSV_ROWS = 5000

HOST = os.getenv("HOST", "127.0.0.1")
# Browser origins allowed to call the API directly. The bundled frontend goes
# through a same-origin proxy and does not need an entry here.
CORS_ORIGINS = [
    o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()
]
# Required to call POST /train-model. Without it the endpoint is disabled.
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "")
