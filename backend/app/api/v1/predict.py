from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.config import MAX_CSV_BYTES, MAX_CSV_ROWS
from app.ml.csv_format import parse_sonar_csv
from app.schemas.sonar import SonarInput
from app.services.predictor import predictor
from app.utils.response import api_response, join_features

router = APIRouter()


@router.post("/predict")
def predict(data: SonarInput):
    result = predictor.predict([data.data])[0]
    name = "Rock" if result["prediction"] == "R" else "Mine"
    return api_response(
        message=f"The object is a {name}.",
        data={"features": join_features(data.data), **result},
    )


@router.post("/predict-csv")
def predict_csv(file: UploadFile = File(...)):
    raw = file.file.read(MAX_CSV_BYTES + 1)
    if len(raw) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="The CSV file is larger than 5 MB.")
    try:
        X, labels = parse_sonar_csv(raw, max_rows=MAX_CSV_ROWS)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    rows = [
        {"features": join_features(x), **result} for x, result in zip(X, predictor.predict(X))
    ]
    if labels:
        for row, label in zip(rows, labels):
            row["actual"] = label
    return api_response(message="Success", data=rows)
