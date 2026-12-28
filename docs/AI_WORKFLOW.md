# AI workflow note

I used two AI tools. **Claude Code** was my main tool for planning, code, tests and documentation, and it wrote most of the code. When the project was built, I used **Codex** as a second opinion to test it again. My job was to decide what we were building, question the choices and approve each step.

## How I worked

I didn't start with code. I first asked Claude Code to explain the assignment, then to write a complete plan. After that we built one phase at a time, and it stopped for my approval after each one.

I started from Google Docs itself. I had Claude Code go through its features with me, then I chose which ones to build and in what order. The core editor, file upload and sharing came first. For the one extra feature I picked "Suggest and approve", because it makes sharing safer without the cost of live co-editing.

## Where AI saved me time

- **Coding.** All the planned features were live about 80 minutes after the first commit.
- **Testing.** It wrote 112 automated tests and checked far more cases than I could have covered by hand in this time, such as every role against every action.

## What I changed

| AI suggested | What I chose | Why |
| --- | --- | --- |
| TypeScript | JavaScript | I have hands-on experience with it, so I can read the code and explain it. |
| A backend inside Next.js | FastAPI | It's what I use most, especially for work with AI agents. |
| Its first design | A look much closer to Google Docs | When I build a light version of a product, I want even the small details to feel familiar. |

## What AI got wrong

- Its first database driver was blocked by Windows security on my laptop, so we switched to another one.
- If a reply from the server was lost, saving again could show a false conflict warning.
- The new dropdown menu threw an error when the window was resized.

All three came out in testing and were fixed.

## How the work was checked

- **By me, on the live site:** I uploaded my own Word files, edited them, and went through the suggester role from start to finish.
- **By Claude Code:** it ran the automated tests, went through the main flows in a browser on desktop and phone sizes, and sent two saves to the real database at the same moment to confirm that only one wins.
- **By Codex:** a separate check of the finished app, so the tool that wrote the code wasn't the only one judging it. It reported no issues.

## What I learned

Don't rely on AI completely. It is very good at writing and testing code quickly, but someone still has to decide what is worth building, what to leave out, and whether the result is right. Those decisions were mine.
