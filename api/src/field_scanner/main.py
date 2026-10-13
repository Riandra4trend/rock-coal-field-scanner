"""ASGI entry point: ``uv run uvicorn field_scanner.main:app --port 8000``."""

from __future__ import annotations

from field_scanner.app import create_app

app = create_app()
