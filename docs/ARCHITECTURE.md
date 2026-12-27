# Architecture note

## What I prioritized

The timebox was 240 minutes, so I put reliability of the core flow ahead of the number of features.

1. **Never lose someone's work.** Autosave, retry after a failed save, and no silent overwriting.
2. **Clear access rules.** Every permission is checked on the server and tested.
3. **One feature done properly.** "Suggest and approve" lets someone propose changes without touching the document. The owner sees exactly what would change and decides.

I deployed an almost empty app first, so hosting problems showed up early rather than at the end.

## How it fits together

```text
Browser
   |
Next.js frontend        (Vercel, the public link)
   |  forwards /api/*
FastAPI backend         (Vercel)
   |
Postgres                (Supabase)
```

The browser talks to one address only. That keeps the session cookie first-party and avoids cross-origin setup. Local development and tests use SQLite, so nobody needs an account or key to run the project.

| Part | Choice | Reason |
| --- | --- | --- |
| Editor | Tiptap | Mature rich text that stores structured JSON instead of raw HTML |
| Backend | FastAPI, Pydantic, SQLAlchemy | Strict input checks and good support for reading Word files |
| Database | Supabase Postgres | Durable storage that serverless functions can share |

## Data

- **documents** hold the title, the content as JSON, the owner and a `version` number.
- **document_shares** hold one role per person per document.
- **suggestions** hold the proposed content, the content it started from, and that version number.

The owner is stored on the document itself, so there is always exactly one.

## Decisions worth explaining

**Saving uses version numbers.** The browser sends the version it started from. The database updates the row only if that version is still current, in a single statement, so two people saving at the same moment cannot both succeed. The second person keeps their text on screen and is told what happened.

**Accepting a suggestion uses the same rule.** If the document changed after the suggestion was made, it becomes outdated and cannot be accepted, because accepting it would erase newer work. The decision and the document change happen in one transaction.

**Access is checked in one place.** Every document route goes through `backend/app/access.py`. Someone without access gets "not found", so they cannot learn that a document exists.

**Content is checked against a list of allowed formatting.** The server accepts only the formatting the editor supports, both when saving and when importing a file.

## Tradeoffs

| Choice | What it costs |
| --- | --- |
| Conflict detection instead of live co-editing | Two people cannot type in the same document at once |
| A suggestion is accepted or rejected as a whole | The owner cannot pick single words |
| Demo users with no passwords | Anyone with the link can use the demo accounts |
| JavaScript instead of TypeScript | No compile-time type checks. API validation and tests cover the main boundary. |
| SQLite in tests, Postgres in production | Small differences, so saving and approving were also tested on Postgres |

## What I would change for production

Real sign-in, version history, database migrations and error monitoring would come first. Live co-editing would be a separate project, using a shared editing library such as Yjs.
