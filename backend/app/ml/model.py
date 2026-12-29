"""The classifier itself. Swap the algorithm here; nothing else depends on it."""

import numpy as np
from sklearn.ensemble import ExtraTreesClassifier


def shift_augment(X, y, copies: int, seed: int):
    """Add copies of each reading slid by up to one frequency band.

    Imitates small frequency offsets between sonar sweeps, which makes up for
    some of the missing variety in a 208-row dataset.
    """
    rng = np.random.default_rng(seed)
    bands = np.arange(X.shape[1])
    augmented = [X]
    for _ in range(copies):
        offsets = rng.uniform(-1, 1, size=len(X))
        augmented.append(np.stack([np.interp(bands + o, bands, x) for o, x in zip(offsets, X)]))
    return np.vstack(augmented), np.tile(y, copies + 1)


class SonarClassifier(ExtraTreesClassifier):
    """Extra Trees that augments its own training data.

    Augmenting inside fit() keeps cross-validation honest: the held-out fold
    never contains shifted copies of training rows.
    """

    def fit(self, X, y):
        X, y = shift_augment(np.asarray(X), np.asarray(y), copies=4, seed=1)
        return super().fit(X, y)


def build_model() -> SonarClassifier:
    return SonarClassifier(n_estimators=200, random_state=1)
