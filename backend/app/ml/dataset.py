"""Loading training data: the base dataset plus any labelled CSVs in data/extra."""

import hashlib

import numpy as np

from app.core.config import DATA_PATH, EXTRA_DATA_DIR
from app.ml.csv_format import parse_sonar_csv


def dataset_files() -> list:
    return [DATA_PATH, *sorted(EXTRA_DATA_DIR.glob("*.csv"))]


def dataset_fingerprint() -> str:
    """Changes whenever the training data does, so a stale model can be spotted."""
    digest = hashlib.sha256()
    for path in dataset_files():
        digest.update(path.read_bytes())
    return digest.hexdigest()


def load_dataset() -> tuple[np.ndarray, np.ndarray]:
    features, labels = [], []
    for path in dataset_files():
        try:
            X, y = parse_sonar_csv(path.read_bytes())
        except ValueError as e:
            raise ValueError(f"{path.name}: {e}") from e
        if y is None:
            raise ValueError(f"{path.name}: training data needs an R/M label in column 61.")
        features.append(X)
        labels.extend(y)

    X, y = np.vstack(features), np.array(labels)
    # A reading present in two files would land in both the train and test folds
    # and inflate the measured accuracy.
    _, first = np.unique(X, axis=0, return_index=True)
    keep = np.sort(first)
    return X[keep], y[keep]
