// Self-grader page: builds the rubric form from GET /api/rubric and uses the
// /api/grades routes for full CRUD. Anonymous: the only thing this browser
// remembers is the id and random edit key of its own saved entry.

const STORAGE_KEY = 'apc440-self-grade';

const rowsEl = document.querySelector('#grader-rows');
const form = document.querySelector('#grader-form');
const statusEl = document.querySelector('#status');
const saveButton = document.querySelector('#save-button');
const compareButton = document.querySelector('#compare-button');
const deleteButton = document.querySelector('#delete-button');
const totalEl = document.querySelector('#my-total');
const recordedEl = document.querySelector('#my-recorded');
const possibleEl = document.querySelector('#possible-total');
const resultsEl = document.querySelector('#results');
const compareRowsEl = document.querySelector('#compare-rows');
const logEl = document.querySelector('#request-log');

let rubric = { rows: [], possible: 56, recordedMax: 50 };
let saved = loadSaved(); // { id, editKey } or null
let logStarted = false;

// ---------- small helpers ----------
function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return value && Number.isInteger(value.id) && typeof value.editKey === 'string' ? value : null;
  } catch {
    return null;
  }
}

function storeSaved(value) {
  saved = value;
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked (private windows). The page still works for this visit.
  }
}

function showStatus(message, kind) {
  statusEl.textContent = message;
  statusEl.className = 'status-msg' + (kind ? ' ' + kind : '');
}

function logRequest(method, path, status) {
  if (!logStarted) {
    logEl.textContent = '';
    logStarted = true;
  }
  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString();
  li.textContent = `${time}  ${method} ${path}  ->  ${status}`;
  logEl.prepend(li);
}

// Every API call goes through here, so every request is logged.
async function api(method, path, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  if (saved && path.startsWith('/api/grades/')) {
    options.headers['X-Edit-Key'] = saved.editKey;
  }
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    logRequest(method, path, 'network error');
    throw new Error('Could not reach the server. If it was asleep, wait a minute and try again.');
  }
  logRequest(method, path.replace(/\/\d+$/, '/:id'), `${res.status} ${res.statusText}`);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.error) || `The server answered ${res.status}.`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function oneDecimal(n) {
  return n === null || n === undefined ? 'none yet' : (Math.round(n * 10) / 10).toFixed(1);
}

// ---------- the form ----------
function buildRows() {
  rowsEl.textContent = '';
  for (const row of rubric.rows) {
    const tr = document.createElement('tr');
    tr.className = `row-o${row.objective}`;

    const numCell = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'obj-num';
    if (row.objective === 0) {
      badge.textContent = '✓';
      badge.setAttribute('aria-hidden', 'true');
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = 'Getting started';
      numCell.append(badge, sr);
    } else {
      badge.textContent = String(row.objective);
      numCell.append(badge);
    }

    const nameCell = document.createElement('td');
    nameCell.textContent = row.objectiveName;
    nameCell.style.fontWeight = '700';

    const evidenceCell = document.createElement('td');
    evidenceCell.textContent = row.evidence;

    const maxCell = document.createElement('td');
    maxCell.className = 'points';
    maxCell.textContent = String(row.max);

    const scoreCell = document.createElement('td');
    scoreCell.className = 'my-score';
    const select = document.createElement('select');
    select.name = row.id;
    select.id = `score-${row.id}`;
    select.setAttribute('aria-label', `My score for ${row.evidence}, 0 to ${row.max}`);
    for (let n = 0; n <= row.max; n++) {
      const option = document.createElement('option');
      option.value = String(n);
      option.textContent = String(n);
      select.append(option);
    }
    select.addEventListener('change', updateTotals);
    scoreCell.append(select);

    tr.append(numCell, nameCell, evidenceCell, maxCell, scoreCell);
    rowsEl.append(tr);
  }
  possibleEl.textContent = String(rubric.possible);
}

function readScores() {
  const scores = {};
  for (const row of rubric.rows) {
    scores[row.id] = Number(form.elements[row.id].value);
  }
  return scores;
}

function fillScores(scores) {
  for (const row of rubric.rows) {
    if (Number.isInteger(scores[row.id])) form.elements[row.id].value = String(scores[row.id]);
  }
  updateTotals();
}

function updateTotals() {
  const total = Object.values(readScores()).reduce((sum, n) => sum + n, 0);
  totalEl.textContent = String(total);
  recordedEl.textContent = String(Math.min(total, rubric.recordedMax));
}

function updateButtons() {
  saveButton.textContent = saved ? 'Update my saved scores' : 'Save my scores and compare';
  deleteButton.hidden = !saved;
}

// ---------- class comparison ----------
function bar(value, max, isYou) {
  const outer = document.createElement('span');
  outer.className = 'compare-bar' + (isYou ? ' you' : '');
  outer.setAttribute('aria-hidden', 'true');
  const inner = document.createElement('span');
  const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  inner.style.width = `${pct}%`;
  outer.append(inner);
  return outer;
}

function showResults(stats, mine) {
  document.querySelector('#stat-count').textContent = String(stats.count);
  document.querySelector('#stat-avg-total').textContent = oneDecimal(stats.averageTotal);
  document.querySelector('#stat-avg-recorded').textContent = oneDecimal(stats.averageRecorded);
  document.querySelector('#stat-mine').textContent = mine ? String(mine.recorded) : 'not saved';
  document.querySelector('#stat-mine-sub').textContent = mine
    ? `out of 50 (your total is ${mine.total})`
    : 'save to compare';

  compareRowsEl.textContent = '';
  for (const row of rubric.rows) {
    const tr = document.createElement('tr');
    tr.className = `row-o${row.objective}`;

    const numCell = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'obj-num';
    badge.textContent = row.objective === 0 ? '✓' : String(row.objective);
    if (row.objective === 0) badge.setAttribute('aria-label', 'Getting started');
    numCell.append(badge);

    const evidenceCell = document.createElement('td');
    evidenceCell.textContent = row.evidence;

    const youCell = document.createElement('td');
    const youValue = mine ? mine.scores[row.id] : null;
    youCell.textContent = youValue === null ? 'not saved' : `${youValue} of ${row.max}`;
    youCell.append(bar(youValue, row.max, true));

    const avgCell = document.createElement('td');
    const avg = stats.averages[row.id];
    avgCell.textContent = `${oneDecimal(avg)} of ${row.max}`;
    avgCell.append(bar(avg, row.max, false));

    tr.append(numCell, evidenceCell, youCell, avgCell);
    compareRowsEl.append(tr);
  }
  resultsEl.hidden = false;
}

async function refreshResults(mine) {
  const stats = await api('GET', '/api/stats');
  showResults(stats, mine);
}

// ---------- events ----------
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  saveButton.disabled = true;
  try {
    const body = { scores: readScores() };
    let entry;
    if (saved) {
      entry = await api('PUT', `/api/grades/${saved.id}`, body);
      showStatus('Updated. Your saved scores now match the form.', 'ok');
    } else {
      entry = await api('POST', '/api/grades', body);
      storeSaved({ id: entry.id, editKey: entry.editKey });
      showStatus('Saved. This browser can update or delete your entry later.', 'ok');
    }
    updateButtons();
    await refreshResults(entry);
    resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    if (err.status === 404 && saved) {
      storeSaved(null);
      updateButtons();
      showStatus('Your old entry was not found, so it was cleared. Click Save to make a new one.', 'error');
    } else {
      showStatus(`Error: ${err.message}`, 'error');
    }
  } finally {
    saveButton.disabled = false;
  }
});

compareButton.addEventListener('click', async () => {
  compareButton.disabled = true;
  try {
    let mine = null;
    if (saved) mine = await api('GET', `/api/grades/${saved.id}`);
    await refreshResults(mine);
    showStatus('Class results loaded.', 'ok');
  } catch (err) {
    showStatus(`Error: ${err.message}`, 'error');
  } finally {
    compareButton.disabled = false;
  }
});

deleteButton.addEventListener('click', async () => {
  if (!saved) return;
  if (!window.confirm('Delete your saved scores from the class results? This cannot be undone.')) return;
  deleteButton.disabled = true;
  try {
    await api('DELETE', `/api/grades/${saved.id}`);
    storeSaved(null);
    updateButtons();
    showStatus('Deleted. Your scores are no longer in the class results.', 'ok');
    if (!resultsEl.hidden) await refreshResults(null);
  } catch (err) {
    showStatus(`Error: ${err.message}`, 'error');
  } finally {
    deleteButton.disabled = false;
  }
});

// ---------- start ----------
async function start() {
  try {
    rubric = await api('GET', '/api/rubric');
    buildRows();
    updateTotals();
  } catch (err) {
    rowsEl.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = `Could not load the rubric: ${err.message}`;
    tr.append(td);
    rowsEl.append(tr);
    return;
  }
  if (saved) {
    try {
      const mine = await api('GET', `/api/grades/${saved.id}`);
      fillScores(mine.scores);
      showStatus('Welcome back. Your saved scores are loaded.', 'ok');
    } catch (err) {
      if (err.status === 404) storeSaved(null);
      else showStatus(`Error: ${err.message}`, 'error');
    }
  }
  updateButtons();
}

start();
