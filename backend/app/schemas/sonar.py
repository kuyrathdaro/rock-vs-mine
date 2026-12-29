import math
from typing import List

from pydantic import BaseModel, field_validator

from app.core.config import N_FEATURES


class SonarInput(BaseModel):
    """60 sonar readings, as a list or a comma-separated string."""

    data: List[float]

    @field_validator("data", mode="before")
    @classmethod
    def split_string(cls, v):
        if isinstance(v, str):
            try:
                return [float(x) for x in v.split(",")]
            except ValueError:
                raise ValueError("data string must be comma-separated numbers")
        return v

    @field_validator("data")
    @classmethod
    def check_values(cls, v):
        if len(v) != N_FEATURES:
            raise ValueError(f"data must have exactly {N_FEATURES} values")
        if not all(math.isfinite(x) for x in v):
            raise ValueError("data must not contain NaN or infinite values")
        return v
