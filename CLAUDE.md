# APC 440 Final Project Guide: Project Instructions for Claude Code

This is the instructor's example final project for APC 440 (Web Development).
It is a guide to the final project with idea starters, build reminders, and a
self-grader that saves anonymous practice scores in Render Postgres. Students
read this file as a model, so keep code readable and short, and explain
choices in plain words.

## Stack
- Node.js 24 or newer. ES modules only: `import`, never `require()`.
- Express 5 and pg (node-postgres) are the only npm packages. Core modules use
  the `node:` prefix. No other packages, not even dotenv.
- Listen on `process.env.PORT`, falling back to 3000. Render sets PORT.
- Plain HTML, CSS, and browser JavaScript. No front-end framework, no build step.

## Files
- server.js: the Express app, express.static for public/, the API routes,
  404 handlers, and one error-handling middleware, last.
- db.js: the only pg.Pool. Exports query(text, values), setupDatabase(),
  and isConnected().
- rubric.js: the self-grading rubric (RUBRIC, POSSIBLE, RECORDED_MAX) and
  checkScores(). It must match the last slide of the final project slide deck.
- grades.js: the self-grader handlers: getRubric, getStats, createGrade,
  getGrade, updateGrade, deleteGrade.
- public/: one HTML file per page, styles.css, js/, and downloads/.

## Pages (static files from public/)
- A path with no extension is served as .html: /ideas serves public/ideas.html.
- Pages: index, ideas, front-end, claude, react, database, self-grader, 404.
- Every page has the same header, nav (with aria-current on the current page),
  skip link, and footer. Use public/styles.css for all styling, and add a rule
  only if no existing class fits.

## API endpoints (JSON, all under /api/)
- GET /api/health: server status, database connected or not, entries saved.
- GET /api/rubric: the rubric rows, possible points, and the recorded maximum.
- GET /api/stats: count of entries, average total, average recorded score,
  and the average for each rubric row. 200.
- POST /api/grades: body { scores: { id: number } }. Returns the new entry
  and its editKey, 201.
- GET /api/grades/:id, PUT /api/grades/:id, DELETE /api/grades/:id: need the
  entry's edit key in the X-Edit-Key header. 200, 200, and 204, or 404 when
  the id and key do not match.
- Bad input is a 400 that says what was wrong: a score outside 0 to the row's
  maximum, a missing row, an id that is not a whole number, a missing key, or
  a body that is not JSON.
- If the database is not connected, the self-grader routes answer 503.
- A known API path with the wrong method gets 405. Unknown API paths get 404.

## Privacy
- Never ask for or store a name, email, login, or IP address.
- Store only the scores, the total, timestamps, and a random edit key made
  with crypto.randomUUID(). Never send the edit key back except once, when
  the entry is created.

## Database
- Render Postgres, reached with pg. The connection string comes only from
  process.env.DATABASE_URL. Never write it in code, log it, or send it to the
  browser.
- Locally, npm run dev loads .env with --env-file-if-exists. .env is in
  .gitignore. On Render, DATABASE_URL is the Internal URL in Environment.
- SSL: no SSL on Render (process.env.RENDER is set); otherwise
  ssl: { rejectUnauthorized: false } for the External URL.
- Parameterized queries only ($1, $2, ...). Never build SQL from strings.
- setupDatabase() runs once before app.listen and uses CREATE TABLE IF NOT
  EXISTS. If the database is missing or down, the server still starts and
  every page still works.

## Browser code
- Show anything from the server or a visitor with textContent, never innerHTML.
- Every request the self-grader sends is logged on the page with its method,
  path, and status, so students can see CRUD happen.

## Accessibility
- One h1 per page and headings in order. A skip link on every page.
- Every form control has a label or aria-label. Everything works by keyboard.
- Status messages use aria-live="polite". Text contrast is at least 5:1.
- Never use color alone to show meaning: objective colors always come with a
  number, and the "Getting started" rows have a check mark plus hidden text.
- No em dashes in any page text.

## Before reporting completion
- Start the server, request every route you added or changed, and check the
  status code and body. Then stop the server.
- List which files changed and why.
