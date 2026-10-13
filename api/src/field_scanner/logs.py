"""Structured logging: one JSON object per line, with the version and the request ID on every line.

Fields: ``ts``, ``level``, ``service``, ``version``, ``env``, ``logger``, ``msg``, ``request_id``, then the
``extra=`` fields. Values under sensitive keys (secrets, and personal or site-confidential data such as a
sampler's name or the GPS position of a sample) are masked, and e-mail addresses and phone numbers are
scrubbed from free text. Redaction is a safety net, not a licence to log those values.
"""

from __future__ import annotations

import json
import logging
import re
import sys
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any

SERVICE = "field-scanner-api"
MASK = "***"
SENSITIVE_KEYS = frozenset(
    {
        "password",
        "secret",
        "token",
        "authorization",
        "cookie",
        "api_key",
        "apikey",
        "captured_by",
        "actor",
        "email",
        "phone",
        "latitude",
        "longitude",
        "location",
        "data_base64",
        "photo",
    }
)
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?<!\w)(?:\+62|0)8\d{7,11}(?!\w)")
_RECORD_FIELDS = frozenset(logging.LogRecord("", logging.INFO, "", 0, "", None, None).__dict__) | {
    "message",
    "asctime",
}
_request_id: ContextVar[str | None] = ContextVar("request_id", default=None)


def current_request_id() -> str | None:
    return _request_id.get()


def bind_request_id(value: str | None) -> object:
    return _request_id.set(value)


def reset_request_id(token: object) -> None:
    _request_id.reset(token)  # type: ignore[arg-type]


def scrub_text(text: str) -> str:
    return PHONE.sub(MASK, EMAIL.sub(MASK, text))


def redact(value: Any, key: str | None = None) -> Any:
    if key is not None and key.lower() in SENSITIVE_KEYS:
        return MASK
    if isinstance(value, str):
        return scrub_text(value)
    if isinstance(value, dict):
        return {str(k): redact(v, str(k)) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [redact(item) for item in value]
    if value is None or isinstance(value, (bool, int, float)):
        return value
    return scrub_text(str(value))


class JsonLineFormatter(logging.Formatter):
    def __init__(self, version: str, env: str) -> None:
        super().__init__()
        self._static = {"service": SERVICE, "version": version, "env": env}

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "ts": datetime.fromtimestamp(record.created, tz=UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname.lower(),
            **self._static,
            "logger": record.name,
            "msg": scrub_text(record.getMessage()),
            "request_id": current_request_id(),
        }
        for key, value in record.__dict__.items():
            if key not in _RECORD_FIELDS and not key.startswith("_"):
                payload.setdefault(key, redact(value, key))
        if record.exc_info:
            payload["exc"] = scrub_text(self.formatException(record.exc_info))
        return json.dumps(payload, default=str)


def configure_logging(version: str, env: str, level: str) -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonLineFormatter(version, env))
    root = logging.getLogger()
    root.handlers = [handler]
    root.setLevel(level.upper())
    for name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        logger = logging.getLogger(name)
        logger.handlers = []
        logger.propagate = name != "uvicorn.access"
