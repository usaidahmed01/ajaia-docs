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

## Roles

| Role | What they can do |
| --- | --- |
| Owner | Edit, share, delete, and accept or reject suggestions |
| Can edit | Edit and rename the document |
| Can suggest | Propose changes. The document changes only if the owner accepts. |
| Can view | Read only |

To try it, sign in as Sara, share a document with `lina@example.com` as "Can suggest", then sign in as Lina in a private window. The four demo users are listed on the sign-in page and need no password.

## Supported files

Upload a `.txt`, `.md` or `.docx` file, up to 2 MB, to turn it into an editable document. Headings, bold, italic, underline and lists are kept. Images are left out, table rows become lines of text, and links keep only their text. The app tells you when something was left out.

Try it with the files in [`samples`](samples).

## Tests

```bash
cd backend
uv run python -m pytest
```

```bash
cd frontend
npm test
```
