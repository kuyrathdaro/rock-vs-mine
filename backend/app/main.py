from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1 import model, predict, train
from app.core.config import CORS_ORIGINS, HOST
from app.services.predictor import predictor


@asynccontextmanager
async def lifespan(_: FastAPI):
    predictor.ready()  # load (or train) up front so the first prediction is fast
    yield


app = FastAPI(
    title="Rock vs Mine",
    lifespan=lifespan,
    swagger_ui_parameters={"syntaxHighlight.theme": "dracula"},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    """Report the first problem as plain text, like every other error."""
    message = exc.errors()[0]["msg"].removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={"detail": message})


@app.get("/health")
def health():
    return {"status": "ok"}


for router in (predict.router, model.router, train.router):
    app.include_router(router)

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=HOST, port=8000)
