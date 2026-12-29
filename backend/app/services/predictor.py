"""Keeps one trained model in memory and answers predictions with it."""

import threading

import numpy as np

from app.ml import registry
from app.ml.train import train


class Predictor:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._bundle: dict | None = None

    def ready(self) -> dict:
        """Load the saved model, training one first if there is none."""
        if self._bundle is None:
            with self._lock:
                if self._bundle is None:
                    self._bundle = registry.load() or train()
        return self._bundle

    @property
    def info(self) -> dict:
        return self.ready()["info"]

    @property
    def demo(self):
        """(features, labels) of real readings the model was not trained on."""
        return self.ready()["demo"]

    def retrain(self) -> dict:
        with self._lock:
            self._bundle = train()
            return self._bundle["info"]

    def predict(self, samples) -> list[dict]:
        """Classify rows of 60 features as 'R' or 'M' with the winning class probability."""
        model = self.ready()["model"]
        probabilities = model.predict_proba(np.asarray(samples, dtype=float))
        best = probabilities.argmax(axis=1)
        return [
            {"prediction": str(model.classes_[i]), "confidence": round(float(row[i]), 4)}
            for i, row in zip(best, probabilities)
        ]


predictor = Predictor()
