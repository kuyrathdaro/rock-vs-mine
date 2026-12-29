"""Train, evaluate and save the model. Run with: python -m app.ml.train"""

import logging

import sklearn
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split

from app.core.config import DEMO_PER_CLASS
from app.ml import registry
from app.ml.dataset import dataset_fingerprint, load_dataset
from app.ml.model import build_model

logger = logging.getLogger(__name__)


def train() -> dict:
    X, y = load_dataset()
    model = build_model()

    # The dataset is tiny, so a single hold-out split is mostly luck. Score with
    # cross-validation instead.
    cv = StratifiedKFold(n_splits=10, shuffle=True, random_state=1)
    scores = cross_validate(model, X, y, cv=cv, scoring=["accuracy", "roc_auc"])

    # The app offers sample readings to try. Keep those out of the final fit, or
    # the model would just recite answers it has memorised.
    X_fit, X_demo, y_fit, y_demo = train_test_split(
        X, y, test_size=2 * DEMO_PER_CLASS, stratify=y, random_state=1
    )
    model.fit(X_fit, y_fit)

    bundle = {
        "model": model,
        "sklearn_version": sklearn.__version__,
        "fingerprint": dataset_fingerprint(),
        "demo": (X_demo, y_demo),
        "info": {
            "algorithm": "Extra Trees",
            "samples": len(y),
            "cv_accuracy": round(float(scores["test_accuracy"].mean()), 4),
            "cv_roc_auc": round(float(scores["test_roc_auc"].mean()), 4),
        },
    }
    try:
        registry.save(bundle)
    except OSError as e:
        # e.g. a read-only volume: still serve the model from memory.
        logger.warning("Could not save the model: %s", e)
    return bundle


if __name__ == "__main__":
    print(train()["info"])
