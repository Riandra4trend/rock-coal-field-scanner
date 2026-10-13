# Developer shortcuts. GNU make from the repository root (Git Bash on Windows); `make help` lists every target.
# Every target delegates to the npm script of the same purpose in the root package.json, so on a machine
# without make, `npm run <name>` is the equivalent (`make check` is `npm run check`).

.PHONY: help version setup train demo-photos contact-sheet device-bundle parity seed api mobile-web study test test-py test-mobile lint typecheck check format build ci screenshots compose-check

help: ## List the available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-16s %s\n", $$1, $$2}'

version: ## Print the product version (root package.json)
	npm run --silent version

setup: ## Install Python 3.12, the uv workspace and the mobile app
	npm run setup

train: ## Render the synthetic splits, train, export ONNX, calibrate and write the reports
	npm run ml:train

demo-photos: ## Export synthetic demo photos to fixtures/demo-photos
	npm run ml:demo-photos

contact-sheet: ## Render the labelled synthetic contact sheet in ml/reports
	npm run ml:contact-sheet

device-bundle: ## Export the on-device model bundle for the app from the served ONNX graph
	npm run ml:device

parity: ## Write the fixture that checks the app's TypeScript port against the server
	npm run ml:parity

seed: ## Reset the demo database and seed it through the real services
	npm run api:seed

api: ## Run the API on http://127.0.0.1:8000
	npm run api

mobile-web: ## Run the Expo dev server for the web target
	npm run mobile:web

study: ## Run the calorific interval simulation study
	npm run study:intervals

test: ## Every test suite: Python (pytest) then the mobile app (Vitest)
	npm run test

test-py: ## Python tests: scanner core, ML and API
	npm run test:py

test-mobile: ## Mobile app unit tests (Vitest, two workers)
	npm run test:mobile

lint: ## Ruff, Biome and the repository text rules
	npm run lint

typecheck: ## mypy strict and the TypeScript check
	npm run typecheck

check: ## Lint and typecheck
	npm run check

format: ## Format Python and TypeScript
	npm run format

build: ## Build the Python wheels and the Expo web export
	npm run build

ci: ## What CI runs: check, every test suite and the build
	npm run ci

screenshots: ## Seed, start the stack, capture docs/screenshots with Chrome, stop everything
	npm run screenshots

compose-check: ## Validate docker-compose.yml without starting anything
	npm run compose:check
