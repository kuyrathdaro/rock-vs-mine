import secrets

from fastapi import APIRouter, Depends, Header, HTTPException

from app.core import config
from app.services.predictor import predictor
from app.utils.response import api_response

router = APIRouter()


def require_admin(x_admin_token: str = Header(default="")) -> None:
    if not config.ADMIN_TOKEN:
        raise HTTPException(status_code=403, detail="Training over HTTP is disabled. Set ADMIN_TOKEN to enable it.")
    if not secrets.compare_digest(x_admin_token.encode(), config.ADMIN_TOKEN.encode()):
        raise HTTPException(status_code=401, detail="Invalid admin token.")


@router.post("/train-model", dependencies=[Depends(require_admin)])
def train():
    return api_response(message="Success", data=predictor.retrain())
