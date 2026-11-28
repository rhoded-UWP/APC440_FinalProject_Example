// The self-grading rubric, in one place.
// The server uses it to check scores, and the browser loads it from
// GET /api/rubric to build the form, so the two can never disagree.
// It matches the last slide of the final project slide deck.

export const RECORDED_MAX = 50;

export const RUBRIC = [
  { id: 'live_site',     objective: 0, objectiveName: 'Getting started', evidence: 'Live site on Render (title slide link)', max: 5 },
  { id: 'github_repo',   objective: 0, objectiveName: 'Getting started', evidence: 'Live GitHub repository (title slide link)', max: 5 },
  { id: 'video',         objective: 0, objectiveName: 'Getting started', evidence: 'Explainer video, 1 to 5 minutes (See it in action)', max: 10 },
  { id: 'o1_front_back', objective: 1, objectiveName: 'Build full-stack', evidence: 'Front end talks to back end', max: 3 },
  { id: 'o1_live_proof', objective: 1, objectiveName: 'Build full-stack', evidence: 'Proof it works live', max: 3 },
  { id: 'o2_decisions',  objective: 2, objectiveName: 'Justify design decisions', evidence: 'Why I built it this way', max: 4 },
  { id: 'o3_requirements', objective: 3, objectiveName: 'Requirements for diverse users', evidence: 'Requirements for real users', max: 4 },
  { id: 'o4_right_fit',  objective: 4, objectiveName: 'Is a web app the right fit?', evidence: 'Is a web app the right answer?', max: 4 },
  { id: 'o5_practices',  objective: 5, objectiveName: 'Professional practices', evidence: 'Professional practices', max: 4 },
  { id: 'o6_crud',       objective: 6, objectiveName: 'Databases and external APIs', evidence: 'Database: create, read, update, delete', max: 1 },
  { id: 'o6_survives',   objective: 6, objectiveName: 'Databases and external APIs', evidence: 'Database: data that survives', max: 1 },
  { id: 'o6_api',        objective: 6, objectiveName: 'Databases and external APIs', evidence: 'External API', max: 2 },
  { id: 'o7_apply_ai',   objective: 7, objectiveName: 'Apply AI tools', evidence: 'Claude as my teammate', max: 5 },
  { id: 'o8_evaluate_ai', objective: 8, objectiveName: 'Evaluate AI output', evidence: 'When Claude got it wrong', max: 5 },
];

export const POSSIBLE = RUBRIC.reduce((sum, row) => sum + row.max, 0); // 56

// Checks a { scores: { id: number } } body. Returns { scores, total } or { error }.
export function checkScores(body) {
  if (!body || typeof body !== 'object' || !body.scores || typeof body.scores !== 'object') {
    return { error: 'Send JSON like { "scores": { "live_site": 5, ... } }.' };
  }
  const scores = {};
  let total = 0;
  for (const row of RUBRIC) {
    const value = body.scores[row.id];
    if (!Number.isInteger(value) || value < 0 || value > row.max) {
      return { error: `"${row.id}" must be a whole number from 0 to ${row.max}.` };
    }
    scores[row.id] = value;
    total += value;
  }
  return { scores, total };
}

export function recordedScore(total) {
  return Math.min(total, RECORDED_MAX);
}
