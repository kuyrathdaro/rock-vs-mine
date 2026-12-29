"""The one CSV format used by uploads, the base dataset and extra training data."""

import io

import numpy as np
import pandas as pd

from app.core.config import N_FEATURES


def parse_sonar_csv(raw: bytes, max_rows: int | None = None) -> tuple[np.ndarray, list[str] | None]:
    """Parse CSV bytes into (features, labels).

    Accepts 60 feature columns, an optional 61st R/M label column and an
    optional header row. Raises ValueError with a user-facing message.
    """
    try:
        df = pd.read_csv(io.BytesIO(raw), header=None, dtype=str, skipinitialspace=True)
    except pd.errors.EmptyDataError:
        raise ValueError("The CSV file is empty.")
    except (pd.errors.ParserError, UnicodeDecodeError):
        raise ValueError(
            "The file could not be read as CSV. Every row needs the same number of columns."
        )

    if df.shape[1] not in (N_FEATURES, N_FEATURES + 1):
        raise ValueError(
            f"Expected {N_FEATURES} columns (plus an optional R/M label), found {df.shape[1]}."
        )

    features = df.iloc[:, :N_FEATURES].apply(pd.to_numeric, errors="coerce")
    first_line = 1
    # A first row without a single number is a header.
    if features.iloc[0].isna().all():
        df, features = df.iloc[1:], features.iloc[1:]
        first_line = 2

    if features.empty:
        raise ValueError("The CSV file has no data rows.")
    if max_rows and len(features) > max_rows:
        raise ValueError(f"The CSV file has more than {max_rows} rows.")

    X = features.to_numpy(dtype=float)
    bad = np.argwhere(~np.isfinite(X))
    if len(bad):
        row, col = bad[0]
        raise ValueError(f"Row {row + first_line}, column {col + 1} is not a valid number.")

    if df.shape[1] == N_FEATURES:
        return X, None

    labels = df[N_FEATURES].fillna("").str.strip().str.upper().tolist()
    names = {"R": "R", "M": "M", "ROCK": "R", "MINE": "M"}
    for i, label in enumerate(labels):
        if label not in names:
            raise ValueError(f"Row {i + first_line}: the label must be R or M.")
    return X, [names[label] for label in labels]
