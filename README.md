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
| Editor | Edit and rename the document |
| Suggester | Propose changes. The document changes only if the owner accepts. |
| Viewer | Read only |

The four demo users are listed on the sign-in page and need no password. The sample "Product launch plan" shows every role:

- **Sara** owns it and has one suggestion to review.
- **Omar** can edit it.
- **Lina** can suggest changes.
- **Ben** can only read it.

To see two people at once, open the second one in a private window.

To delete every document and bring the samples back, run this in `backend`:

```
uv run python -m app.seed --reset
```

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
