import joblib
import pytest
from fastapi.testclient import TestClient

from app.core import config
from app.core.config import DATA_PATH
from app.main import app
from app.ml import dataset, registry
from app.services.predictor import predictor

ROWS = DATA_PATH.read_text().split()
FEATURES = [",".join(row.split(",")[:60]) for row in ROWS]


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    # Train into a temp folder so tests never touch the real saved model.
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(config, "MODEL_PATH", tmp_path_factory.mktemp("models") / "model.joblib")
        mp.setattr(dataset, "EXTRA_DATA_DIR", tmp_path_factory.mktemp("extra"))
        mp.setattr(predictor, "_bundle", None)
        with TestClient(app) as c:
            yield c


def upload(client, text):
    return client.post("/predict-csv", files={"file": ("a.csv", text)})


def test_trains_on_startup_and_reloads_saved_model(client):
    info = client.get("/model-info").json()["data"]
    assert info["samples"] == 208
    assert info["cv_accuracy"] > 0.8
    saved_at = config.MODEL_PATH.stat().st_mtime_ns
    predictor._bundle = None
    assert client.get("/model-info").json()["data"] == info
    assert config.MODEL_PATH.stat().st_mtime_ns == saved_at  # loaded, not retrained


def test_predict_accepts_string_and_list(client):
    as_text = client.post("/predict", json={"data": FEATURES[0]}).json()["data"]
    as_list = client.post("/predict", json={"data": [float(x) for x in FEATURES[0].split(",")]}).json()["data"]
    assert as_text == as_list
    assert as_text["prediction"] in ("R", "M")
    assert 0.5 <= as_text["confidence"] <= 1


@pytest.mark.parametrize("data", ["1,2", "a," * 59 + "a", ",".join(["nan"] * 60), None, {}])
def test_predict_rejects_bad_input(client, data):
    r = client.post("/predict", json={"data": data})
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str)


def test_csv_plain_labelled_and_header(client):
    plain = upload(client, "\n".join(FEATURES)).json()["data"]
    assert len(plain) == 208 and "actual" not in plain[0]
    labelled = upload(client, "\n".join(ROWS)).json()["data"]
    assert [r["prediction"] for r in labelled] == [r["prediction"] for r in plain]
    assert labelled[0]["actual"] == "R" and labelled[-1]["actual"] == "M"
    header = ",".join(f"f{i}" for i in range(60))
    assert len(upload(client, f"{header}\n{FEATURES[0]}").json()["data"]) == 1


@pytest.mark.parametrize(
    "text, message",
    [
        ("", "empty"),
        ("1,2,3", "found 3"),
        (FEATURES[0] + "\n" + FEATURES[1].replace("0.0453", "oops", 1), "Row 2, column 1"),
        (FEATURES[0] + ",X", "label must be R or M"),
        (",".join(f"f{i}" for i in range(60)), "no data rows"),
        (FEATURES[0] + "\n" + ROWS[1], "same number of columns"),
        (b"\xff\xfe\x00\x81", "CSV"),
    ],
)
def test_csv_errors_are_explained(client, text, message):
    r = upload(client, text)
    assert r.status_code == 422
    assert message in r.json()["detail"]


def test_sample(client):
    data = client.get("/sample", params={"label": "M"}).json()["data"]
    assert data["actual"] == "M" and len(data["features"].split(",")) == 60
    # Unseen by the model: not one of the readings it memorised.
    fitted = predictor._bundle["model"].predict_proba(dataset.load_dataset()[0]).max(axis=1)
    assert (fitted < 1).sum() <= len(predictor.demo[1]) == 16
    assert client.get("/sample", params={"label": "X"}).status_code == 422


def test_training_endpoint_needs_the_admin_token(client, monkeypatch):
    assert client.post("/train-model").status_code == 403
    monkeypatch.setattr(config, "ADMIN_TOKEN", "secret")
    assert client.post("/train-model").status_code == 401
    assert client.post("/train-model", headers={"X-Admin-Token": "wrong"}).status_code == 401
    r = client.post("/train-model", headers={"X-Admin-Token": "secret"})
    assert r.status_code == 200 and r.json()["data"]["samples"] == 208


def test_extra_training_data_is_merged_without_duplicates(client):
    before = dataset.dataset_fingerprint()
    extra = dataset.EXTRA_DATA_DIR / "more.csv"
    new_row = ",".join(["0.5"] * 60) + ",Mine"
    extra.write_text(f"{ROWS[0]}\n{new_row}\n")
    try:
        X, y = dataset.load_dataset()
        assert len(X) == 209 and y[-1] == "M"
        assert dataset.dataset_fingerprint() != before
        extra.write_text(FEATURES[0])
        with pytest.raises(ValueError, match="more.csv.*label"):
            dataset.load_dataset()
    finally:
        extra.unlink()


def test_unusable_model_files_are_ignored(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "MODEL_PATH", tmp_path / "model.joblib")
    assert registry.load() is None
    joblib.dump({"model": None}, config.MODEL_PATH)  # an older layout
    assert registry.load() is None
    config.MODEL_PATH.write_bytes(b"garbage")
    assert registry.load() is None
