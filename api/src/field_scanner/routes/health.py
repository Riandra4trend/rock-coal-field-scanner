"""GET /health: status, the product version, and which model bundle is being served."""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from field_scanner.logs import SERVICE
from field_scanner.state import AppState, get_state
from field_scanner.version import app_version

router = APIRouter(tags=["health"])
State = Annotated[AppState, Depends(get_state)]


class ModelInfo(BaseModel):
    model_id: str
    model_version: str
    onnx_sha256: str
    trained_on: Literal["synthetic textures"] = "synthetic textures"


class Health(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    database: Literal["ok", "unavailable"]
    model: ModelInfo


@router.get("/health")
def health(state: State) -> Health:
    database_ok = state.database.ping()
    bundle = state.bundle
    return Health(
        status="ok" if database_ok else "degraded",
        service=SERVICE,
        version=app_version(),
        database="ok" if database_ok else "unavailable",
        model=ModelInfo(
            model_id=bundle.model_id, model_version=bundle.model_version, onnx_sha256=bundle.onnx_sha256[:12]
        ),
    )
