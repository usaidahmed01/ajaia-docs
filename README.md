# Ajaia Docs

A lightweight collaborative document editor. Work in progress: see [the build plan](docs/PLAN.md).

## Run locally

You need [Node.js](https://nodejs.org) 22 or later and [uv](https://docs.astral.sh/uv/). uv installs the right Python version for you. No accounts or keys are needed, because local data is stored in a SQLite file.

**Terminal 1, backend**

```bash
cd backend
uv sync
uv run python -m app.seed
uv run python -m uvicorn app.main:app --reload --port 8000
```

**Terminal 2, frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

## Tests

```bash
cd backend
uv run python -m pytest
```

```bash
cd frontend
npm test
```
