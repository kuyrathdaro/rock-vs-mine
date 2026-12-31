# Rock vs Mine: guide for coding agents

A web app that predicts whether a sonar reading (60 values) is a rock or a mine. FastAPI and scikit-learn
backend, React and TypeScript frontend. `README.md` has the features, settings, project structure and
model details; this file covers what an agent needs to work here safely.

## Working rules

- **`main` changes only by pull request.** Work on a branch and never push to `main`.
- **Merge only when the owner has typed that they want that merge.** Open the pull request and leave it
  unmerged. Passing checks or an approval from another agent are not permission.
- **No deploys yet.** Do not deploy the app or add automatic deployment.
- **The trained model stays on the owner's PC.** `backend/models/sonar_model.joblib` is git-ignored: never
  commit, force-add, upload or publish it.
- **No tokens or secrets in the repo.** `ADMIN_TOKEN` and similar values come from environment variables.
  The root folder has no `.gitignore`, so a root `.env` would not be ignored: check `git status` before
  committing.
- **No automatic deletion.** Do not delete files, data, models or branches, or add code or jobs that do,
  unless the owner asks for it.

## Setup and run

Needs Python 3.14 and Node.js 26. Run each block from the repository root, in its own terminal.

```bash
# API on http://localhost:8000 (docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
python -m app.main
```

```bash
# App on http://localhost:5173, forwards /api to the backend
cd frontend
npm ci
npm run dev
```

Or run both with `docker compose up --build` and open `http://localhost:3000`.

## Test

Run these before opening a pull request, with the backend virtual environment active:

```bash
(cd backend && pytest)
(cd frontend && npm run lint && npm test && npm run build)
```

`.github/workflows/ci.yml` runs the same checks on every push and pull request, plus `npm audit`,
`pip-audit`, and a Docker build with a real prediction. The audits can fail because of a newly published
advisory, without any code change.

## Things to know

- The backend trains and saves a model when the saved one is missing, unreadable, or was made with another
  scikit-learn version or other training data. This **overwrites** `sonar_model.joblib`, so changing the
  scikit-learn version or the data replaces the owner's model on the next start.
- joblib files can run code when opened. Only load the file this app wrote, never an upload or a download.
- `backend/app/ml/` stays independent of the web layer, and `backend/app/api/v1/` holds HTTP routes only.
- CSV files are git-ignored except `backend/data/sonar_data.csv`, so data in `backend/data/extra/` stays local.
- `requirements*.txt` are generated. Edit the `.in` files and regenerate them as `README.md` describes.
