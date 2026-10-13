"""Typed errors, and the one place they become responses.

Every non-2xx response is ``{"error": {"code", "message", "details", "request_id"}}``. A client never sees
exception text, SQL or stack traces; the cause goes to the log under the same request ID.
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from field_scanner.logs import current_request_id
from field_scanner.messages import ErrorCode, error_message

log = logging.getLogger(__name__)

STATUS_CODES = {404: ErrorCode.NOT_FOUND, 405: ErrorCode.METHOD_NOT_ALLOWED, 413: ErrorCode.PAYLOAD_TOO_LARGE}


class AppError(Exception):
    status_code = 400
    code: str = ErrorCode.BAD_REQUEST

    def __init__(self, message: str | None = None, *, details: Any = None) -> None:
        self.message = message or error_message(self.code)
        self.details = details
        super().__init__(self.message)


class ValidationFailed(AppError):
    status_code = 422
    code = ErrorCode.VALIDATION_ERROR


class NotFound(AppError):
    status_code = 404
    code = ErrorCode.NOT_FOUND


class SampleConflict(AppError):
    status_code = 409
    code = ErrorCode.SAMPLE_CONFLICT


class InvalidTransition(AppError):
    status_code = 409
    code = ErrorCode.INVALID_TRANSITION


class PayloadTooLarge(AppError):
    status_code = 413
    code = ErrorCode.PAYLOAD_TOO_LARGE


class UnreadablePhoto(AppError):
    status_code = 422
    code = ErrorCode.UNREADABLE_PHOTO


def envelope(status_code: int, code: str, message: str, details: Any = None) -> JSONResponse:
    request_id = current_request_id()
    body = {"error": {"code": code, "message": message, "details": details, "request_id": request_id}}
    headers = {"X-Request-ID": request_id} if request_id else None
    return JSONResponse(status_code=status_code, content=body, headers=headers)


async def _app_error(_: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, AppError)
    log.info("request failed", extra={"code": exc.code, "status": exc.status_code})
    return envelope(exc.status_code, exc.code, exc.message, exc.details)


async def _validation_error(_: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, RequestValidationError)
    details = [{"loc": [str(part) for part in error["loc"]], "msg": error["msg"]} for error in exc.errors()]
    return envelope(422, ErrorCode.VALIDATION_ERROR, error_message(ErrorCode.VALIDATION_ERROR), details)


async def _http_error(_: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, StarletteHTTPException)
    code = STATUS_CODES.get(exc.status_code, ErrorCode.BAD_REQUEST)
    return envelope(exc.status_code, code, error_message(code))


def internal_error_response() -> JSONResponse:
    return envelope(500, ErrorCode.INTERNAL_ERROR, error_message(ErrorCode.INTERNAL_ERROR))


def install_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, _app_error)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(StarletteHTTPException, _http_error)
