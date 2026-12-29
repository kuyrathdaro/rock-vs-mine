import random
from typing import Literal

from fastapi import APIRouter

from app.services.predictor import predictor
from app.utils.response import api_response, join_features

router = APIRouter()


@router.get("/model-info")
def model_info():
    return api_response(message="Success", data=predictor.info)


@router.get("/sample")
def sample(label: Literal["R", "M"]):
    """A random real reading the model has never seen, for trying the app out."""
    X, y = predictor.demo
    row = random.choice(X[y == label])
    return api_response(message="Success", data={"features": join_features(row), "actual": label})
