"""Application factory. Start-up migrates the database and loads the model bundle, failing fast if the
bundle does not match its model card."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from field_scanner.errors import install_error_handlers
from field_scanner.logs import configure_logging
from field_scanner.request_context import RequestContextMiddleware
from field_scanner.routes import health, lab, samples, tools
from field_scanner.settings import Settings, load_settings
from field_scanner.state import AppState
from field_scanner.store.db import Database
from field_scanner.version import app_version
from field_scanner.vision.bundle import load_bundle
from field_scanner.xrf.thresholds import load_rules

log = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved = settings or load_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        configure_logging(app_version(), resolved.env, resolved.log_level)
        database = Database(resolved.database)
        database.migrate()
        bundle = load_bundle(resolved.model_dir)
        bundle.thresholds_for(resolved.target_coverage)
        rules = load_rules(resolved.xrf_thresholds)
        app.state.scanner = AppState(resolved, database, bundle, rules)
        log.info(
            "started",
            extra={
                "model_version": bundle.model_version,
                "target_coverage": resolved.target_coverage,
                "xrf_rules": len(rules),
            },
        )
        yield

    app = FastAPI(title="Rock & Coal Field Scanner API", version=app_version(), lifespan=lifespan)
    install_error_handlers(app)
    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )
    for module in (health, samples, tools, lab):
        app.include_router(module.router)
    return app
