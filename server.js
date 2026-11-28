// APC 440 Final Project Guide: an Express 5 server with a Render Postgres self-grader.
import express from 'express';
import path from 'node:path';
import { setupDatabase, isConnected, query } from './db.js';
import { getRubric, getStats, createGrade, getGrade, updateGrade, deleteGrade } from './grades.js';

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(import.meta.dirname, 'public');
const startedAt = new Date();

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));

// Pages: /ideas serves public/ideas.html, and so on.
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

// ---------- API ----------
// Health check: proves the server and the database are alive.
app.get('/api/health', async (req, res) => {
  let entries = null;
  if (isConnected()) {
    const result = await query('SELECT COUNT(*)::int AS count FROM self_grades');
    entries = result.rows[0].count;
  }
  res.json({
    status: 'ok',
    database: isConnected() ? 'connected' : 'not connected',
    selfGradesSaved: entries,
    uptimeSeconds: Math.round(process.uptime()),
    startedAt: startedAt.toISOString(),
    node: process.version,
  });
});

// If the database is down, the self-grader routes answer 503 instead of hanging.
function needsDatabase(req, res, next) {
  if (!isConnected()) {
    return res.status(503).json({ error: 'The database is not connected right now, so scores cannot be saved or compared.' });
  }
  next();
}

app.get('/api/rubric', getRubric);
app.get('/api/stats', needsDatabase, getStats);
app.post('/api/grades', needsDatabase, createGrade);
app.get('/api/grades/:id', needsDatabase, getGrade);
app.put('/api/grades/:id', needsDatabase, updateGrade);
app.delete('/api/grades/:id', needsDatabase, deleteGrade);

// Known API paths with the wrong method get 405. Unknown API paths get 404.
app.all(['/api/health', '/api/rubric', '/api/stats', '/api/grades', '/api/grades/:id'], (req, res) => {
  res.status(405).json({ error: `${req.method} is not allowed here.` });
});
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Unknown pages get the friendly 404 page.
app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

// One error handler, last. A bad request never crashes the server.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request body is too large.' });
  }
  console.error(err);
  res.status(err.status === 503 ? 503 : 500).json({ error: 'Something went wrong on the server.' });
});

await setupDatabase();
app.listen(PORT, () => {
  console.log(`Final Project Guide running at http://localhost:${PORT}`);
});
