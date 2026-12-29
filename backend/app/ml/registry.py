"""Saving and loading the trained model on disk."""

import logging

import joblib
import sklearn

from app.core import config
from app.ml.dataset import dataset_fingerprint

logger = logging.getLogger(__name__)


def save(bundle: dict) -> None:
    config.MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, config.MODEL_PATH, compress=3)


def load() -> dict | None:
    """The saved model, or None when it is missing or out of date.

    joblib files can run code when opened, so only ever load the file this app
    wrote itself: never one from an upload or a download.
    """
    if not config.MODEL_PATH.exists():
        return None
    try:
        bundle = joblib.load(config.MODEL_PATH)
        # Pickled models are not portable across scikit-learn versions.
        if (
            bundle["sklearn_version"] == sklearn.__version__
            and bundle["fingerprint"] == dataset_fingerprint()
        ):
            return bundle
    except Exception as e:
        # Damaged, or saved by a different version of this app or its libraries.
        logger.warning("Ignoring unreadable model file: %r", e)
    return None
