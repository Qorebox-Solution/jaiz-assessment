const express = require('express');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');
const { Resend } = require('resend');

const app = express();
const PORT = process.env.PORT || 8080;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ADMIN_KEY = process.env.ADMIN_KEY;
const DATABASE_URL = process.env.DATABASE_URL;
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// --- Database ---
let pool = null;

async function initDB() {
  if (!DATABASE_URL) { console.log('No DATABASE_URL — submissions will not be stored'); return; }
  const connStr = DATABASE_URL.replace(/[?&]sslmode=[^&]*/g, '');
  pool = new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false } });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS submissions (
      id SERIAL PRIMARY KEY,
      submitted_at TIMESTAMPTZ DEFAULT NOW(),
      role TEXT,
      department TEXT,
      division TEXT,
      answers JSONB,
      scores JSONB,
      overall REAL,
      maturity TEXT,
      comments TEXT
    )
  `);
  console.log('Database ready');
}
initDB().catch(err => console.error('DB init failed:', err.message));

// --- Static files ---
app.use(express.static(path.join(__dirname, '..')));

// --- Gemini proxy ---
app.post('/api/gemini', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  const { contents, systemInstruction, stream } = req.body;

  const url = stream
    ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:streamGenerateContent?alt=sse&key=${GEMINI_API_KEY}`
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${GEMINI_API_KEY}`;

  const body = { contents };
  if (systemInstruction) body.systemInstruction = systemInstruction;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText });
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const reader = response.body.getReader();
      const pump = async () => {
        while (true) {
          const { done, value } = await reader.read();
          if (done) { res.end(); return; }
          res.write(Buffer.from(value));
        }
      };
      pump().catch(() => res.end());
    } else {
      const data = await response.json();
      res.json(data);
    }
  } catch (err) {
    res.status(502).json({ error: 'Failed to reach Gemini API' });
  }
});

// --- Email notification ---
async function notifySubmission(submission) {
  if (!resend || !NOTIFY_EMAIL) return;
  const emails = NOTIFY_EMAIL.split(',').map(e => e.trim()).filter(Boolean);
  if (emails.length === 0) return;

  const scoresHtml = (submission.scores || [])
    .map(s => `<tr><td style="padding:4px 12px 4px 0">${s.name}</td><td style="font-weight:600">${s.score}/5</td></tr>`)
    .join('');

  try {
    await resend.emails.send({
      from: 'Maturity Assessment <notifications@qorebox.com>',
      to: emails,
      subject: `New Assessment Submission — ${submission.maturity} (${submission.overall}/5)`,
      html: `
        <div style="font-family:-apple-system,sans-serif;max-width:600px">
          <h2 style="color:#1a1a2e">New Assessment Submission</h2>
          <table style="font-size:14px;margin:12px 0">
            <tr><td style="padding:4px 12px 4px 0;color:#666">Role</td><td>${submission.role || '—'}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#666">Division</td><td>${submission.department || '—'}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#666">Group</td><td>${submission.division || '—'}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#666">Overall Score</td><td><strong>${submission.overall}/5</strong> (${submission.maturity})</td></tr>
          </table>
          ${submission.comments ? `<p style="font-size:14px;color:#333"><strong>Comments:</strong> ${submission.comments}</p>` : ''}
          <h3 style="margin-top:20px;color:#1a1a2e">Scores by Area</h3>
          <table style="font-size:13px">${scoresHtml}</table>
          <p style="margin-top:24px;font-size:12px;color:#999">
            <a href="https://digmaturity.qorebox.com/admin.html">View all submissions in the admin portal</a>
          </p>
        </div>
      `
    });
  } catch (err) {
    console.error('Email notification failed:', err.message);
  }
}

// --- Submissions API ---
app.post('/api/submissions', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  const { role, department, division, answers, scores, overall, maturity, comments } = req.body;

  try {
    // Check for existing submission with identical answers from the same person
    const existing = await pool.query(
      `SELECT id, submitted_at FROM submissions WHERE role = $1 AND department = $2 AND division = $3 AND answers = $4`,
      [role, department, division, JSON.stringify(answers)]
    );
    if (existing.rows.length > 0) {
      return res.json({ ok: true, id: existing.rows[0].id, submitted_at: existing.rows[0].submitted_at, duplicate: true });
    }

    const result = await pool.query(
      `INSERT INTO submissions (role, department, division, answers, scores, overall, maturity, comments)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, submitted_at`,
      [role, department, division, JSON.stringify(answers), JSON.stringify(scores), overall, maturity, comments || '']
    );

    notifySubmission({ role, department, division, scores, overall, maturity, comments });

    res.json({ ok: true, id: result.rows[0].id, submitted_at: result.rows[0].submitted_at });
  } catch (err) {
    console.error('Submission error:', err.message);
    res.status(500).json({ error: 'Failed to save submission' });
  }
});

// --- Admin API ---
function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'] || req.query.key;
  if (key !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

app.get('/api/admin/submissions', requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  try {
    const result = await pool.query(
      `SELECT id, submitted_at, role, department, division, scores, overall, maturity, comments
       FROM submissions ORDER BY submitted_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

app.get('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  try {
    const result = await pool.query('SELECT * FROM submissions WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

app.get('/api/admin/export', requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  try {
    const result = await pool.query('SELECT * FROM submissions ORDER BY submitted_at DESC');
    const rows = result.rows;

    let csv = 'ID,Submitted,Role,Department,Division,Overall,Maturity,Comments\n';
    rows.forEach(r => {
      csv += `${r.id},"${r.submitted_at}","${r.role || ''}","${r.department || ''}","${r.division || ''}",${r.overall},"${r.maturity}","${(r.comments || '').replace(/"/g, '""')}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=jaiz-submissions.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

app.get('/api/admin/dashboard', requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  try {
    const result = await pool.query(
      `SELECT id, submitted_at, role, department, division, scores, overall, maturity FROM submissions ORDER BY submitted_at DESC`
    );
    const rows = result.rows;
    if (!rows.length) return res.json({ total: 0 });

    const total = rows.length;
    const avgOverall = +(rows.reduce((s, r) => s + (r.overall || 0), 0) / total).toFixed(2);

    const areaMap = {};
    rows.forEach(r => {
      (r.scores || []).forEach(s => {
        if (!areaMap[s.id]) areaMap[s.id] = { id: s.id, name: s.name, sum: 0, count: 0 };
        areaMap[s.id].sum += s.score;
        areaMap[s.id].count++;
      });
    });
    const areaScores = Object.values(areaMap).map(a => ({ id: a.id, name: a.name, score: +(a.sum / a.count).toFixed(2) }));
    areaScores.sort((a, b) => b.score - a.score);

    const deptMap = {};
    rows.forEach(r => {
      const d = r.department || 'Unknown';
      if (!deptMap[d]) deptMap[d] = { name: d, submissions: 0, sum: 0, areaMap: {} };
      deptMap[d].submissions++;
      deptMap[d].sum += r.overall || 0;
      (r.scores || []).forEach(s => {
        if (!deptMap[d].areaMap[s.id]) deptMap[d].areaMap[s.id] = { id: s.id, name: s.name, sum: 0, count: 0 };
        deptMap[d].areaMap[s.id].sum += s.score;
        deptMap[d].areaMap[s.id].count++;
      });
    });
    const divisions = Object.values(deptMap).map(d => ({
      name: d.name,
      submissions: d.submissions,
      overall: +(d.sum / d.submissions).toFixed(2),
      areaScores: Object.values(d.areaMap).map(a => ({ id: a.id, name: a.name, score: +(a.sum / a.count).toFixed(2) }))
    })).sort((a, b) => b.overall - a.overall);

    const roles = {};
    rows.forEach(r => { const rl = r.role || 'Unknown'; roles[rl] = (roles[rl] || 0) + 1; });

    const maturityLabel = avgOverall < 1.5 ? 'Ad-hoc' : avgOverall < 2.5 ? 'Emerging' : avgOverall < 3.5 ? 'Defined' : avgOverall < 4.5 ? 'Managed' : 'Optimised';

    res.json({ total, avgOverall, maturityLabel, areaScores, divisions, roles });
  } catch (err) {
    console.error('Dashboard error:', err.message);
    res.status(500).json({ error: 'Failed to build dashboard' });
  }
});

app.delete('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not available' });

  try {
    await pool.query('DELETE FROM submissions WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// --- Catch-all ---
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
