# Ajaia Docs: Build Plan

A lightweight collaborative document editor for the Ajaia AI-Native Full Stack Developer assignment.

**Status:** Phases 0 to 5 are built. Submission is next. "Ajaia Docs" is a working name.

## 1. The product in one paragraph

People can create, format, import and share documents in the browser. What sets it apart is **Suggest and approve**: an owner can let someone propose changes without letting them alter the document. The owner sees exactly what would change, then accepts or rejects it.

**Why this feature:** in a team, the hard part of a shared document is often trusting who changed what. This solves that without the cost and risk of real-time editing.

**Success means** a reviewer can open one link, sign in with one click, and complete the whole sharing flow without reading instructions.

## 2. Scope

### Must have (assignment requirements)

| # | Requirement | What we build |
|---|---|---|
| 1 | Create, rename, edit, save, reopen | Document list, editable title, autosave |
| 2 | Rich text | Bold, italic, underline, H1-H3, bulleted and numbered lists, undo/redo |
| 3 | File upload | `.txt`, `.md` or `.docx` becomes a new editable document, 2 MB limit |
| 4 | Sharing | Owner, share by email, "My documents" and "Shared with me" |
| 5 | Persistence | Documents, formatting and access stored in Postgres |
| 6 | Quality | Validation, error handling, automated tests, setup instructions |
| 7 | Deployment | One public link on Vercel |

### Signature feature (only after the must-haves are live)

Viewer, Suggester and Editor roles, plus the suggestion review flow.

### Deliberately not building

| Left out | Reason |
|---|---|
| Real-time co-editing, live cursors | Biggest risk in the timebox. We detect conflicts instead, so work is never silently overwritten. |
| Accept/reject for each word | Needs full change tracking inside the editor. We review a suggestion as a whole. |
| Comments, version history, export | Optional stretch items. We go deep on one instead. |
| AI writing assistant | Needs an API key and a running cost, and is not part of the request. |
| Real sign-up and passwords | Seeded users are allowed and make sharing faster to test. |
| Images, tables, fonts, colors, page breaks | Not required, and each one complicates import and comparison. |
| Public links, email invites, folders | Not needed to demonstrate clear sharing logic. |

## 3. Users and permissions

Four seeded demo users, each with one-click sign-in. No passwords.

| User | Email | Role on the main sample document |
|---|---|---|
| Sara Khan | sara@example.com | Owner |
| Omar Malik | omar@example.com | Editor |
| Lina Torres | lina@example.com | Suggester |
| Ben Carter | ben@example.com | Viewer |

| Action | Owner | Editor | Suggester | Viewer | No access |
|---|:-:|:-:|:-:|:-:|:-:|
| Read | Yes | Yes | Yes | Yes | No |
| Edit content, rename | Yes | Yes | No | No | No |
| Submit a suggestion | No | No | Yes | No | No |
| See suggestions | All | All | Own | No | No |
| Accept or reject | Yes | No | No | No | No |
| Manage sharing, delete | Yes | No | No | No | No |

**Rules**
- Every permission is checked in FastAPI. Hiding a button in the UI is never the protection.
- No access returns `404`, so the app does not reveal that a document exists.
- Access without a high enough role returns `403`.

## 4. Screens

1. **Sign in:** four user cards, with a note that this is a demo and not for private data.
2. **Documents:** "My documents" and "Shared with me", title search, New document, Upload file. Shared items show the owner and your role.
3. **Editor:** title, toolbar, page-like writing area, save status, Share button, role badge. Viewers get a read-only page.
4. **Share dialog:** add by email, choose or change a role, remove access.
5. **Suggest mode:** the suggester edits a private draft, adds an optional note and submits. The page says clearly that the document itself is unchanged.
6. **Review panel:** author, note, additions and deletions highlighted, Accept and Reject.

Every screen needs loading, empty and error states, visible keyboard focus and a usable small-screen layout.

**Save status:** `Saving...`, `Saved`, `Could not save, retry`, `Changed by someone else`.

## 5. Main flows

**Autosave.** After a short pause in typing, the frontend sends the content with the version it started from. If versions match, the server saves and raises the version by one. If not, it returns `409` and saves nothing. The user's text stays on screen, and they can copy it before loading the latest version.

**Import.** Check extension, size and content, convert to the editor's format, create a document owned by the uploader, then open it. If something was dropped, such as an image, the user is told.

**Suggest and approve**
1. Lina opens the document, edits a draft and submits it.
2. Sara sees a pending suggestion and opens the comparison.
3. **Accept** replaces the content and raises the version in one transaction. **Reject** leaves the document untouched.
4. If the document changed after Lina started, the suggestion is marked **Outdated** and cannot be accepted, because accepting it would erase newer work. Lina submits again from the latest version.

## 6. Architecture

```text
Browser
   |
   v
Next.js frontend (Vercel project 1, the only public link we share)
   |  /api/* is forwarded, so the browser sees a single site
   v
FastAPI backend (Vercel project 2)
   |
   v
Supabase Postgres
```

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js, JavaScript, Tailwind | Fast to build and native to Vercel |
| Editor | Tiptap | Mature rich text, stores structured JSON |
| Backend | FastAPI, Pydantic, SQLAlchemy | Strict validation, and Python handles `.docx` well |
| Database | Supabase Postgres | Durable, free for reviewers |
| Local and test database | SQLite | Runs locally with no account or keys |
| Tests | Pytest | Covers permissions and saving, where bugs hurt most |

**Tradeoffs we accept**
- JavaScript has no compile-time type checks. Pydantic validation and API tests cover the important boundary.
- SQLite and Postgres differ slightly, so the main flows are also tested against the live deployment.
- Two Vercel projects are more setup than one, in return for a clean frontend/backend split.

**Fallback:** if FastAPI fails on Vercel in the first deployment check, the backend moves into Next.js. The API and database design below stay the same.

### Folder layout

```text
AJAIA/
  frontend/          Next.js app
  backend/           FastAPI app, database models, import code, seed script
    tests/
  docs/
    PLAN.md
    ARCHITECTURE.md
    AI_WORKFLOW.md
  README.md
  SUBMISSION.md
  VIDEO_URL.txt
```

## 7. Data model

**users:** `id`, `name`, `email` (unique)

**documents:** `id`, `owner_id`, `title`, `content` (JSON), `version`, `created_at`, `updated_at`

**document_shares:** `document_id`, `user_id`, `role` (viewer, suggester, editor), `created_at`. One row per user per document.

**suggestions:** `id`, `document_id`, `author_id`, `base_version`, `base_content`, `content`, `note`, `status` (pending, accepted, rejected), `created_at`, `resolved_at`

- The owner lives on the document, not in shares, so there is always exactly one.
- `base_content` keeps the comparison correct even after the document moves on.
- "Outdated" is worked out by comparing versions, not stored.
- Deleting a document deletes its shares and suggestions.

## 8. API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | App and database check |
| GET | `/api/auth/demo-users` | Users for the sign-in page |
| POST | `/api/auth/login` | Sign in as a demo user |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Current user |
| GET | `/api/documents` | Owned and shared lists |
| POST | `/api/documents` | Create |
| POST | `/api/documents/import` | Create from a file |
| GET | `/api/documents/{id}` | Open, includes your role |
| PATCH | `/api/documents/{id}` | Rename |
| PUT | `/api/documents/{id}/content` | Save with version check |
| DELETE | `/api/documents/{id}` | Delete |
| GET, POST | `/api/documents/{id}/shares` | List, or add and change access |
| DELETE | `/api/documents/{id}/shares/{user_id}` | Remove access |
| GET, POST | `/api/documents/{id}/suggestions` | List or submit |
| POST | `/api/suggestions/{id}/accept` | Accept |
| POST | `/api/suggestions/{id}/reject` | Reject |

Errors share one shape, with a message that is safe to show the user:

```json
{ "error": { "code": "version_conflict", "message": "This document changed since you opened it." } }
```

## 9. Validation and security

- Signed, HTTP-only session cookie.
- Titles are trimmed and limited to 200 characters. An empty title becomes "Untitled document".
- Saved content must use only the formatting we support and stay under a size limit.
- Uploads: extension allowlist, 2 MB limit, UTF-8 check for text, and an unpacked-size limit for `.docx`.
- Sharing rejects unknown emails and sharing with yourself.
- Row Level Security is switched on for the Supabase tables with no public policies, so only our backend can reach the data.
- Secrets exist only in environment variables. The live app refuses to start without its database URL instead of falling back to SQLite.

**Known limit:** anyone with the link can sign in as a demo user. That is intentional for review and would be the first thing replaced in production.

## 10. Tests

**Automated (Pytest)**
1. Formatting survives save and reopen.
2. Each role can do only what the permission table allows.
3. A user without access gets `404`, and access ends when a share is removed.
4. Saving from an old version returns `409` and changes nothing.
5. `.txt`, `.md` and `.docx` import correctly. Wrong type, oversized and damaged files are refused.
6. Accept updates the document, reject does not, and an outdated suggestion cannot be accepted.

**By hand on the live link:** the full flow in two browsers as two users, refresh after editing, a failed save, each file type, and a phone-sized screen.

## 11. Deployment

1. Usaid creates the Supabase project, the GitHub repository and two Vercel projects.
2. Environment variables are entered directly in Vercel, never in chat or Git.

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | Supabase pooled connection |
| `SESSION_SECRET` | Backend | Signs the session cookie |
| `BACKEND_URL` | Frontend | Where `/api` is forwarded |

3. Create the tables and seed the demo data.
4. Test the live link in a private window.

**Keeping it alive:** free Supabase projects can pause when unused, which could break the demo before review. A daily scheduled health check that touches the database reduces that risk, and the link should still be checked by hand during the review period.

## 12. Build order

| Phase | Work | Done when |
|---|---|---|
| 0 | Tiny Next.js + FastAPI + database app, deployed | The live page shows data from Supabase |
| 1 | Sign-in, documents, editor, autosave | Formatting survives a refresh on the live link |
| 2 | Sharing and permission tests | Two users see the right access |
| 3 | File import | All three file types open as documents |
| 4 | Roles, suggest and approve | The full review flow works live |
| 5 | Polish and bug fixes | Every screen has loading, empty and error states |
| 6 | Documents, video, Drive folder | Submission checklist is complete |

**Time rules, using the portal timer**
- Phase 4 starts only if at least **90 minutes** remain and phases 0-3 are live.
- With **60 minutes** left, no new features. Only fixes and submission work.
- With **15 minutes** left, submit.

**If we fall behind, cut in this order:** suggestion notes, title search, the suggestion feature. With suggestions cut, sharing keeps Viewer and Editor. Never cut the core flow, tests, live link or video.

## 13. Risks

| Risk | Response |
|---|---|
| FastAPI problem on Vercel | Deploy first, switch to Next.js if needed |
| Local Python (3.14, 3.15) differs from Vercel's version | Pin one version that Vercel supports, and confirm it in phase 0 |
| Word files with complex layouts | Import text, headings, basic formatting and lists, and report what was dropped |
| Comparison misses formatting-only changes | Show the old words removed and the same words added with their new formatting |
| Demo data gets messed up by visitors | One command restores the sample data |
| Running out of time | Time rules and cut order above |

## 14. Submission checklist

One Google Drive folder, readable by anyone with the link:

- [ ] Source code, without `.env`, `node_modules` or local databases
- [ ] `README.md` with setup, supported file types and test accounts
- [ ] `ARCHITECTURE.md`
- [ ] `AI_WORKFLOW.md`
- [ ] `SUBMISSION.md` with contents, what works, what is incomplete and the next 2-4 hours
- [ ] Live product link
- [ ] `VIDEO_URL.txt`
- [ ] Screenshots
- [ ] Drive, live and video links all tested in a private window

### Video outline (3-5 minutes)

1. The problem and what was built
2. Sara creates, formats and refreshes a document, then imports a file
3. Sara shares it, and Lina suggests a change
4. Sara reviews and accepts it
5. What was left out and why, key decisions, and how AI was used

## 15. AI workflow record

Kept up to date while building so the final note is true. **Usaid should reword the final version in their own voice and be able to explain every part.**

| Topic | AI proposed | Final decision |
|---|---|---|
| Language | TypeScript | Usaid chose JavaScript |
| Backend | Next.js server code | Usaid chose FastAPI, with Next.js as the fallback |
| Extra feature | Suggest and approve, version history or AI assistant | Usaid approved the plan with Suggest and approve |

**Problem found:** the first Postgres driver, `psycopg`, was blocked by Windows Application Control on the build machine. We kept that protection on and switched to `pg8000`, a pure Python driver, with Supabase's certificate verified.

**Checks that shaped the code:** a lost server reply could have shown a false conflict, so a repeated save of the same content now counts as saved. Two saves sent at the same moment were tested on Supabase: one succeeds and the other is refused.

**Way of working:** Usaid asked for one phase at a time, with approval before the next, and commits after each meaningful piece.

**Interface:** Usaid asked for a look closer to Google Docs. The layout and menus follow it, with our own name, icon and colors. Testing the new dropdown found that it raised an error when the window was resized while open; that was fixed and checked again.

Still to record: useful prompts, AI mistakes found, code rejected and how each part was checked.

## 16. After this version

With another 2-4 hours: per-change accept/reject, version history, and real sign-in. Real-time editing would follow as a separate piece of work.
