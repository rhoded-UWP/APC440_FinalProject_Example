// Self-grader API handlers: full CRUD on the self_grades table.
// Anonymous by design: no names, no logins, no IP addresses are stored.
// When a visitor saves scores, the server makes a random edit key and sends
// it back once. The browser keeps it (localStorage) and sends it in the
// X-Edit-Key header to read, update, or delete that one entry.
import { randomUUID } from 'node:crypto';
import { query } from './db.js';
import { RUBRIC, POSSIBLE, RECORDED_MAX, checkScores, recordedScore } from './rubric.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'The id must be a positive whole number.' });
    return null;
  }
  return id;
}

function readKey(req, res) {
  const key = req.get('X-Edit-Key') || '';
  if (!UUID_PATTERN.test(key)) {
    res.status(400).json({ error: 'Send your edit key in the X-Edit-Key header.' });
    return null;
  }
  return key;
}

// Turns a database row into the JSON the browser sees. The edit key is never included.
function toEntry(row) {
  const scores = {};
  for (const item of RUBRIC) scores[item.id] = row[item.id];
  return {
    id: row.id,
    scores,
    total: row.total,
    recorded: recordedScore(row.total),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /api/rubric
export function getRubric(req, res) {
  res.json({ possible: POSSIBLE, recordedMax: RECORDED_MAX, rows: RUBRIC });
}

// GET /api/stats : the class comparison (Read)
export async function getStats(req, res) {
  const result = await query(`
    SELECT COUNT(*)::int AS count,
           AVG(total)::float AS avg_total,
           AVG(LEAST(total, $1))::float AS avg_recorded,
           AVG(live_site)::float AS live_site,
           AVG(github_repo)::float AS github_repo,
           AVG(video)::float AS video,
           AVG(o1_front_back)::float AS o1_front_back,
           AVG(o1_live_proof)::float AS o1_live_proof,
           AVG(o2_decisions)::float AS o2_decisions,
           AVG(o3_requirements)::float AS o3_requirements,
           AVG(o4_right_fit)::float AS o4_right_fit,
           AVG(o5_practices)::float AS o5_practices,
           AVG(o6_crud)::float AS o6_crud,
           AVG(o6_survives)::float AS o6_survives,
           AVG(o6_api)::float AS o6_api,
           AVG(o7_apply_ai)::float AS o7_apply_ai,
           AVG(o8_evaluate_ai)::float AS o8_evaluate_ai
    FROM self_grades
  `, [RECORDED_MAX]);
  const row = result.rows[0];
  const averages = {};
  for (const item of RUBRIC) averages[item.id] = row[item.id];
  res.json({
    count: row.count,
    averageTotal: row.avg_total,
    averageRecorded: row.avg_recorded,
    averages,
    possible: POSSIBLE,
    recordedMax: RECORDED_MAX,
  });
}

// POST /api/grades : save a new set of scores (Create)
export async function createGrade(req, res) {
  const checked = checkScores(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const s = checked.scores;
  const editKey = randomUUID();
  const result = await query(`
    INSERT INTO self_grades (edit_key, live_site, github_repo, video,
      o1_front_back, o1_live_proof, o2_decisions, o3_requirements, o4_right_fit,
      o5_practices, o6_crud, o6_survives, o6_api, o7_apply_ai, o8_evaluate_ai, total)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
    RETURNING *
  `, [editKey, s.live_site, s.github_repo, s.video, s.o1_front_back, s.o1_live_proof,
      s.o2_decisions, s.o3_requirements, s.o4_right_fit, s.o5_practices, s.o6_crud,
      s.o6_survives, s.o6_api, s.o7_apply_ai, s.o8_evaluate_ai, checked.total]);
  res.status(201).json({ ...toEntry(result.rows[0]), editKey });
}

// GET /api/grades/:id : your own saved scores (Read), needs your edit key
export async function getGrade(req, res) {
  const id = readId(req, res); if (id === null) return;
  const key = readKey(req, res); if (key === null) return;
  const result = await query('SELECT * FROM self_grades WHERE id = $1 AND edit_key = $2', [id, key]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'No saved scores match that id and key.' });
  res.json(toEntry(result.rows[0]));
}

// PUT /api/grades/:id : change your saved scores (Update), needs your edit key
export async function updateGrade(req, res) {
  const id = readId(req, res); if (id === null) return;
  const key = readKey(req, res); if (key === null) return;
  const checked = checkScores(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const s = checked.scores;
  const result = await query(`
    UPDATE self_grades SET live_site = $3, github_repo = $4, video = $5,
      o1_front_back = $6, o1_live_proof = $7, o2_decisions = $8, o3_requirements = $9,
      o4_right_fit = $10, o5_practices = $11, o6_crud = $12, o6_survives = $13,
      o6_api = $14, o7_apply_ai = $15, o8_evaluate_ai = $16, total = $17, updated_at = now()
    WHERE id = $1 AND edit_key = $2
    RETURNING *
  `, [id, key, s.live_site, s.github_repo, s.video, s.o1_front_back, s.o1_live_proof,
      s.o2_decisions, s.o3_requirements, s.o4_right_fit, s.o5_practices, s.o6_crud,
      s.o6_survives, s.o6_api, s.o7_apply_ai, s.o8_evaluate_ai, checked.total]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'No saved scores match that id and key.' });
  res.json(toEntry(result.rows[0]));
}

// DELETE /api/grades/:id : remove your saved scores (Delete), needs your edit key
export async function deleteGrade(req, res) {
  const id = readId(req, res); if (id === null) return;
  const key = readKey(req, res); if (key === null) return;
  const result = await query('DELETE FROM self_grades WHERE id = $1 AND edit_key = $2', [id, key]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'No saved scores match that id and key.' });
  res.status(204).end();
}
