// The only database connection for this site.
// Render Postgres, reached with pg. The connection string comes only from
// process.env.DATABASE_URL: never written in code, never logged.
import pg from 'pg';

const url = process.env.DATABASE_URL;

// On Render (process.env.RENDER is set) the Internal URL needs no SSL.
// Anywhere else we use the External URL, and Render requires SSL there.
const pool = url
  ? new pg.Pool({
      connectionString: url,
      ssl: process.env.RENDER ? false : { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000,
    })
  : null;

let connected = false;

export function isConnected() {
  return connected;
}

// Every query goes through here. Values always travel separately as $1, $2, ...
export async function query(text, values = []) {
  if (!pool) {
    const err = new Error('Database is not configured');
    err.status = 503;
    throw err;
  }
  return pool.query(text, values);
}

// Runs once before the server starts listening.
// Creates the table if it is missing. If the database is down, the site
// still starts: every page works, and the self-grader says it cannot save.
export async function setupDatabase() {
  if (!pool) {
    console.error('DATABASE_URL is not set. Pages work, but the self-grader cannot save.');
    return;
  }
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS self_grades (
        id              SERIAL PRIMARY KEY,
        edit_key        UUID NOT NULL,
        live_site       SMALLINT NOT NULL,
        github_repo     SMALLINT NOT NULL,
        video           SMALLINT NOT NULL,
        o1_front_back   SMALLINT NOT NULL,
        o1_live_proof   SMALLINT NOT NULL,
        o2_decisions    SMALLINT NOT NULL,
        o3_requirements SMALLINT NOT NULL,
        o4_right_fit    SMALLINT NOT NULL,
        o5_practices    SMALLINT NOT NULL,
        o6_crud         SMALLINT NOT NULL,
        o6_survives     SMALLINT NOT NULL,
        o6_api          SMALLINT NOT NULL,
        o7_apply_ai     SMALLINT NOT NULL,
        o8_evaluate_ai  SMALLINT NOT NULL,
        total           SMALLINT NOT NULL,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    connected = true;
    console.log('Database connected. self_grades table is ready.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
  }
}
