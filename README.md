# APC 440 Final Project Guide

An example final project for APC 440 (Web Development): a guide to the final
project with idea starters, build reminders, and a self-grader that saves
anonymous practice scores in Render Postgres and compares them with the class.

- **Front end:** plain HTML, CSS, and JavaScript in `public/`
- **Back end:** Node.js 24 and Express 5 (`server.js`)
- **Database:** Render Postgres through `pg` (`db.js`, `grades.js`)
- **External API:** Open-Meteo, on the React page (`public/js/weather-demo.js`)

## Run it on your computer

1. `npm install`
2. Copy `.env.example` to `.env` and paste your Render Postgres **External** Database URL.
3. `npm run dev`, then open http://localhost:3000

Without a `.env`, every page still works, and the self-grader says it cannot save.

## Deploy on Render

1. **Database:** Render Dashboard, New, Postgres. Free plan, any region (note it).
2. **Web Service:** New, Web Service, connect this GitHub repository.
   - Language: Node
   - Region: the same region as the database
   - Build Command: `npm ci`
   - Start Command: `npm start`
   - Instance Type: Free
3. **Environment:** add `DATABASE_URL` with the database's **Internal** Database URL.
4. Deploy. Check `/api/health`: it should say `"database": "connected"`.

The free database expires 30 days after it is created, with a 14-day grace
period before Render deletes it. Create a new one each term, or upgrade it.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Server status and whether the database is connected |
| GET | `/api/rubric` | The rubric rows, 56 possible, 50 recorded |
| GET | `/api/stats` | Count, average total, average recorded, and per-row averages |
| POST | `/api/grades` | Save scores. Returns the entry and its edit key (201) |
| GET | `/api/grades/:id` | Your saved scores. Needs `X-Edit-Key` |
| PUT | `/api/grades/:id` | Change your saved scores. Needs `X-Edit-Key` |
| DELETE | `/api/grades/:id` | Delete your saved scores (204). Needs `X-Edit-Key` |

No names, logins, or IP addresses are stored.
