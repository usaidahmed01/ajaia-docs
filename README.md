# Ajaia Docs

A lightweight document editor for teams. Write, import and share documents, and let people **suggest changes that you approve**.

**Live app:** https://ajaia-docs-six-brown.vercel.app

![Reviewing a suggestion](docs/screenshots/5-review.jpg)

More detail: [architecture](docs/ARCHITECTURE.md), [how AI was used](docs/AI_WORKFLOW.md), [submission summary](SUBMISSION.md).

## Try it

Pick a person on the sign-in page. There are no passwords. The sample "Product launch plan" shows every role:

| Person | Role | What they can do |
| --- | --- | --- |
| Sara | Owner | Edit, share, delete, and accept or reject suggestions |
| Omar | Editor | Edit and rename the document |
| Lina | Suggester | Propose changes. The document changes only if the owner accepts. |
| Ben | Viewer | Read only |

To see two people at once, open the second one in a private window. This is a public demo, so please do not add private information.

## Supported files

Upload a `.txt`, `.md` or `.docx` file, up to 2 MB, to turn it into an editable document. Headings, bold, italic, underline and lists are kept. Images are left out, table rows become lines of text, and links keep only their text. The app tells you when something was left out.

Try it with the files in [`samples`](samples).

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

Open http://localhost:3000. The API reference is at http://localhost:3000/api/docs.

To delete every document and bring the samples back, run this in `backend`:

```bash
uv run python -m app.seed --reset
```

## Tests

```bash
cd backend
uv run python -m pytest
```

```bash
cd frontend
npm test
```

## Deploy

The app runs as two Vercel projects from this repository, plus a Postgres database.

| Project folder | Environment variable | Value |
| --- | --- | --- |
| `backend` | `DATABASE_URL` | Postgres connection string. For Supabase, use the transaction pooler. |
| `backend` | `SESSION_SECRET` | A long random value that signs the session cookie |
| `frontend` | `BACKEND_URL` | Address of the deployed backend, without a trailing slash |

Before the first visit, put the same `DATABASE_URL` in `backend/.env` and run `uv run python -m app.seed` to create the tables and demo users.

## Project layout

```text
frontend/app          Pages
frontend/components   Interface parts
frontend/lib          Autosave, document comparison and API calls
backend/app           API, access rules, file import and database tables
backend/tests         API tests
samples               Files to try the upload with
```
