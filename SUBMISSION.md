# Submission

**Live app:** https://ajaia-docs-six-brown.vercel.app
**Source code:** https://github.com/usaidahmed01/ajaia-docs

## What is included

| Item | Where |
| --- | --- |
| Source code | `source-code.zip` in the Drive folder, or the GitHub link above |
| Setup, supported files and test accounts | `README.md` |
| Architecture note | `docs/ARCHITECTURE.md` |
| AI workflow note | `docs/AI_WORKFLOW.md` |
| Original build plan | `docs/PLAN.md` |
| Screenshots | `docs/screenshots/` |
| Files to try the upload with | `samples/` |
| Walkthrough video link | `VIDEO_URL.txt` |

## Test accounts

Pick a person on the sign-in page. There are no passwords.

| Person | Role on "Product launch plan" |
| --- | --- |
| Sara Khan | Owner, with a suggestion to review |
| Omar Malik | Editor |
| Lina Torres | Suggester |
| Ben Carter | Viewer |

**Two-minute tour:** sign in as Sara, open "Product launch plan", then **Suggestions**. Compare the changes and accept or reject them. To see two people at once, open a private window for the second one.

The demo is public, so another visitor may already have reviewed the sample suggestion. Signing in as Lina and sending a new one shows the same flow.

## What works

- Create, rename, edit, delete and reopen documents, with autosave
- Bold, italic, underline, three heading levels, bulleted and numbered lists
- Upload `.txt`, `.md` and `.docx` files as editable documents
- Share by email as viewer, suggester or editor, change a role, and remove access
- Separate lists for "My documents" and "Shared with me"
- A warning instead of an overwrite when two people change the same document
- **Extra feature:** suggest changes, compare them word by word, then accept or reject
- 100 backend and 12 frontend automated tests

## What is incomplete

- No live co-editing. A second person sees new changes after reloading.
- A suggestion is accepted or rejected as a whole.
- A suggestion that has not been sent is lost if the page is closed. The browser warns first.
- Images, tables and links are not supported. Uploads keep the text and say what was left out.
- Text colors and font choices were left out on purpose, to spend the time on saving, sharing and suggestions.
- Sign-in uses demo accounts only.

## With another 2 to 4 hours

1. Accept or reject each change separately
2. Version history with restore
3. Real sign-in
4. Browser tests that run on every push
