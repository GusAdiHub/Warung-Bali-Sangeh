.PHONY: install lint format-check typecheck test build e2e check
.NOTPARALLEL:
export NEXT_TELEMETRY_DISABLED = 1
PYTHON = .venv/bin/python

install:
	npm --prefix frontend ci
	python3.12 -m venv backend/.venv
	cd backend && $(PYTHON) -m pip install -r requirements.lock
	cd frontend && node_modules/.bin/playwright install chromium

lint:
	npm --prefix frontend run lint
	cd backend && $(PYTHON) -m ruff check app tests

format-check:
	npm --prefix frontend run format-check
	cd backend && $(PYTHON) -m ruff format --check app tests

typecheck:
	npm --prefix frontend run typecheck
	cd backend && $(PYTHON) -m mypy --strict app tests

test e2e: export APP_ENV = test
test e2e: export PGDATABASE = wbs_test

test:
	npm --prefix frontend test
	cd backend && $(PYTHON) -m pytest -q

build:
	cd backend && $(PYTHON) -m compileall -q app
	npm --prefix frontend run build

e2e:
	npm --prefix frontend run e2e

check: lint format-check typecheck test build e2e
