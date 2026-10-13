# Screening API image: FastAPI, ONNX Runtime and the committed model bundle, on Python 3.12.
# Build: docker build --build-arg APP_VERSION=0.1.0 -t field-scanner-api .
# Validated with `docker compose config` only; no image has been built or run for this prototype.

FROM python:3.12-slim AS runtime

ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION} \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    SCANNER_ENV=production \
    SCANNER_DATA_DIR=/data

COPY --from=ghcr.io/astral-sh/uv:0.12 /uv /usr/local/bin/uv

WORKDIR /app
COPY pyproject.toml uv.lock .python-version package.json ./
COPY libs/scanner-core libs/scanner-core
COPY api api
COPY ml/pyproject.toml ml/pyproject.toml
COPY ml/src ml/src
COPY models models

RUN uv sync --frozen --no-dev --package field-scanner-api \
    && useradd --create-home --uid 10001 scanner \
    && mkdir -p /data \
    && chown scanner /data

USER scanner
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD ["/app/.venv/bin/python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"]
CMD ["/app/.venv/bin/uvicorn", "field_scanner.main:app", "--host", "0.0.0.0", "--port", "8000"]
