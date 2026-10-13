"""Request ID and access log for every request, and the last line of defence for unexpected errors.

The ID comes from ``X-Request-ID`` when it is well formed, otherwise a new one is made; it is bound for
every log line of the request and returned in the response header. An exception no handler claimed is
logged with its traceback and answered with the standard 500 envelope, never with its text.
"""

from __future__ import annotations

import logging
import re
import time
import uuid

from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from field_scanner.errors import internal_error_response
from field_scanner.logs import bind_request_id, reset_request_id

log = logging.getLogger(__name__)
HEADER = "x-request-id"
VALID_ID = re.compile(r"^[A-Za-z0-9._-]{8,64}$")


def _incoming_id(scope: Scope) -> str | None:
    for name, value in scope.get("headers", []):
        if name.decode("latin-1").lower() == HEADER:
            candidate = value.decode("latin-1")
            return candidate if VALID_ID.match(candidate) else None
    return None


class RequestContextMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        request_id = _incoming_id(scope) or uuid.uuid4().hex
        token = bind_request_id(request_id)
        started = time.perf_counter()
        state = {"status": 500, "started": False}

        async def send_with_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                state["status"] = message["status"]
                state["started"] = True
                MutableHeaders(scope=message)["X-Request-ID"] = request_id
            await send(message)

        try:
            await self.app(scope, receive, send_with_id)
        except Exception:
            log.exception("unhandled error", extra={"path": scope.get("path")})
            if not state["started"]:
                await internal_error_response()(scope, receive, send_with_id)
        finally:
            duration = round((time.perf_counter() - started) * 1000.0, 1)
            log.info(
                "request",
                extra={
                    "method": scope.get("method"),
                    "path": scope.get("path"),
                    "status": state["status"],
                    "duration_ms": duration,
                },
            )
            reset_request_id(token)
