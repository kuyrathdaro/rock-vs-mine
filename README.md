# 🌊 Rock vs Mine Prediction

A machine learning web application that predicts whether sonar signals indicate a **Rock** or a **Mine** using a trained classification model.

![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.14-green)
![Vite](https://img.shields.io/badge/Vite-8-646cff)
![License](https://img.shields.io/badge/License-GPL--3.0-blue)

![A sample mine is tested: the app predicts a mine, which breaks loose, chases the submarine and explodes](docs/demo.gif)

## ✨ Features

- **Single reading** - Try a real sample in one click, paste 60 values, or draw the echo on an interactive chart
- **CSV upload** - Drag and drop a file to classify many readings; add labels to check accuracy
- **Confidence** - Every prediction says how sure the model is
- **Living ocean** - Animated submarine, sonar pings, mines, rocks, fish and jellyfish that react to each result (respects the system's "reduce motion" setting)
- **Prediction history** - Saved only in your browser (IndexedDB)

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Material UI, Tailwind CSS, SWR, Canvas 2D
- **Backend**: FastAPI, scikit-learn, pandas, NumPy

## 🚀 Getting Started

### Development

Needs Node.js 26 (LTS) and Python 3.14.

```bash
# Terminal 1: API on http://localhost:8000 (docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate   # or: conda activate ml
pip install -r requirements.txt
python -m app.main

# Terminal 2: app on http://localhost:5173
cd frontend
npm install
npm run dev
```

The first start trains the model, which takes a few seconds.

### Docker

```bash
docker compose up --build
```

Open `http://localhost:3000`.

### Settings (optional)

| Variable | Where | Purpose |
|---|---|---|
| `ADMIN_TOKEN` | backend | Enables `POST /train-model`, called with an `X-Admin-Token` header. Disabled when unset. |
| `CORS_ORIGINS` | backend | Comma-separated origins that may call the API directly. Default `http://localhost:5173`. |
| `HOST` | backend | Address used by `python -m app.main`. Default `127.0.0.1`. |
| `VITE_API_URL` | frontend, at build time | API address. Default `/api`, forwarded by Vite and nginx. |

## 📁 Project Structure

```
backend/
├── app/
│   ├── api/v1/       # HTTP routes only: predict, model info and samples, training
│   ├── services/     # predictor: holds the trained model and answers predictions
│   ├── ml/           # Machine learning, independent of the web layer
│   │   ├── csv_format.py   # parse and validate sonar CSVs
│   │   ├── dataset.py      # load the base and extra training data
│   │   ├── model.py        # the algorithm and data augmentation
│   │   ├── train.py        # evaluate, fit, save (also a command)
│   │   └── registry.py     # save and load the trained model
│   ├── schemas/      # Request validation
│   └── core/         # Settings
├── data/             # sonar_data.csv, plus your own CSVs in extra/
├── models/           # Trained model (generated)
├── notebooks/        # Original exploration
└── tests/

frontend/src/
├── scene/            # Animated ocean (canvas) and the events that drive it
├── components/       # layout/ and predict/
├── pages/  hooks/  services/  lib/
└── theme.ts
```

## 🧠 The Model

| Model | Accuracy on unseen readings |
|---|---|
| Logistic regression (original) | about 78% |
| Extra Trees with shift augmentation (current) | about 89% |

Measured with 10-fold cross-validation. With only 208 readings, expect a few points of uncertainty.
Sixteen readings are left out of the final training and used as the app's samples, so those
predictions are genuine. Uploading the bundled dataset itself will score close to 100%, because the
model has already seen most of it.

### Adding training data

Put CSV files in `backend/data/extra/`: 60 values per row, then `R` or `M` in column 61. Restart the
backend and it retrains by itself, or run `python -m app.ml.train` from `backend/`. New readings must be
measured like the original ones: the same 60 frequency bands, scaled from 0 to 1.

## ✅ Checks

```bash
cd backend && pip install -r requirements-dev.txt && pytest
cd frontend && npm run lint && npm test && npm run build && npm audit
```

GitHub Actions runs these on every push and pull request, and also builds and starts the Docker containers.

Python versions are pinned in `requirements*.txt`. To update them, edit the `.in` files if needed, then run
from `backend/` (needs [uv](https://docs.astral.sh/uv/)):

```bash
uv pip compile --upgrade --universal --python-version 3.14 requirements.in -o requirements.txt
uv pip compile --upgrade --universal --python-version 3.14 requirements-dev.in -o requirements-dev.txt
```

## 📊 Dataset

"Connectionist Bench (Sonar, Mines vs. Rocks)" by R. P. Gorman and T. J. Sejnowski, from the
[UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/151/connectionist+bench+sonar+mines+vs+rocks).

## 📝 License

GPL-3.0 - See [LICENSE](LICENSE) for details.
