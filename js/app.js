import { AREAS } from './questions.js';
import { MATURITY_LABELS, calculateAreaScores, calculateOverallScore, getTopAreas, getBottomAreas, generateStandoutText, getMaturityLabel, aggregateAssessments } from './scoring.js';
import { createRadarChart, getRadarChart } from './charts.js';
import { generateReport, askFollowUp, stopGeneration, clearConversation } from './ai-adviser.js';
import { downloadPDF, downloadPNG, downloadCSV, copySummary, saveAnswers, loadAnswers, clearEverything } from './export.js';
import { DEPARTMENTS, DIVISIONS_BY_DEPT } from './org.js';
import { icon, areaIcon } from './icons.js';

/* ─────────────────────────────────────────────
   Constants & state
   ───────────────────────────────────────────── */
const TOTAL_QUESTIONS = AREAS.reduce((n, a) => n + a.questions.length, 0);
const LEVEL_NAMES = MATURITY_LABELS.map(l => l.label);
const SHORT_NAMES = {
  'digital-strategy': 'Strategy', 'data-analytics': 'Data', 'customer-experience': 'Customer',
  'process-automation': 'Automation', 'ai-ml': 'AI & ML', 'cybersecurity': 'Cyber',
  'digital-skills': 'Skills', 'digital-culture': 'Culture', 'tech-infrastructure': 'Infra & Cloud',
  'innovation': 'Innovation', 'regtech': 'RegTech', 'digital-products': 'Products'
};
const ROLES = [
  { value: 'MD', code: 'MD', label: 'Managing Director' },
  { value: 'ED', code: 'ED', label: 'Executive Director' },
  { value: 'HOD (Department)', code: 'HOD', label: 'Head of Department' },
  { value: 'HOD (Division)', code: 'HOD', label: 'Head of Division' },
  { value: 'Other', code: 'Other', label: 'Any other role' }
];
// Roles saved by earlier versions of the app
const LEGACY_ROLES = { HOD: 'HOD (Department)', Staff: 'Other' };

const store = {
  get: (k, fallback) => { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  raw: (k) => localStorage.getItem(k)
};

const state = {
  answers: {},
  profile: {},
  aiReport: null,
  apiKey: '',
  cursor: { area: 0, q: 0 },
  reportTab: 'overview',
  sortByScore: true,
  generating: false
};

function loadState() {
  state.answers = store.get('jaiz_answers', {});
  state.profile = store.get('jaiz_profile', {});
  if (LEGACY_ROLES[state.profile.role]) state.profile.role = LEGACY_ROLES[state.profile.role];
  state.aiReport = store.raw('jaiz_ai_report') || null;
  state.apiKey = store.raw('jaiz_api_key') || '';
  state.cursor = firstUnanswered();
}

const answeredCount = () => Object.keys(state.answers).filter(k => state.answers[k] !== undefined).length;
const hasProfile = () => !!state.profile.name;

function firstUnanswered() {
  for (let a = 0; a < AREAS.length; a++) {
    for (let q = 0; q < AREAS[a].questions.length; q++) {
      if (state.answers[AREAS[a].questions[q].id] === undefined) return { area: a, q };
    }
  }
  return { area: AREAS.length - 1, q: AREAS[AREAS.length - 1].questions.length - 1 };
}

function results() {
  const areaScores = calculateAreaScores(state.answers);
  const overall = calculateOverallScore(areaScores);
  return { areaScores, overall, maturity: getMaturityLabel(overall) };
}

function companyResults() {
  const all = store.get('jaiz_all_assessments', []);
  return all.length ? { all, ...aggregateAssessments(all) } : { all };
}

/* ─────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function toast(msg) {
  const el = $('#toast');
  el.innerHTML = `${icon('check', 16)}<span>${esc(msg)}</span>`;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function fmt(score) {
  return score > 0 ? score.toFixed(1) : '—';
}

// Position on a 5-band scale where each band is equal width (domain 0.5 → 5.5).
function scalePct(score) {
  return Math.max(0, Math.min(100, ((score - 0.5) / 5) * 100));
}

// Sequential navy ramp for heatmap cells.
function heatColor(score) {
  if (!score) return { bg: '#F3F4F6', fg: '#9AA3B2' };
  const t = Math.max(0, Math.min(1, (score - 1) / 4));
  const from = [235, 243, 255], to = [0, 72, 176];
  const rgb = from.map((f, i) => Math.round(f + (to[i] - f) * t));
  return { bg: `rgb(${rgb.join(',')})`, fg: t > 0.5 ? '#fff' : '#0F1B2D' };
}

function levelDot(maturity) {
  return `<span class="level-pill"><span class="level-dot" style="background:${maturity.color}"></span>${maturity.label}</span>`;
}

/* ─────────────────────────────────────────────
   Router
   ───────────────────────────────────────────── */
function go(path) {
  if (location.hash === '#' + path) render();
  else location.hash = path;
}

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'home', args: parts.slice(1) };
}

function render() {
  const route = parseRoute();
  const view = $('#view');
  stopAssessKeys();
  document.body.dataset.route = route.name;

  switch (route.name) {
    case 'setup': renderSetup(view); break;
    case 'assess':
      if (!hasProfile()) return go('/setup');
      if (route.args.length === 2) {
        const a = +route.args[0] - 1, q = +route.args[1] - 1;
        if (AREAS[a]?.questions[q]) state.cursor = { area: a, q };
      }
      renderAssess(view);
      break;
    case 'report':
      state.reportTab = ['overview', 'adviser', 'answers'].includes(route.args[0]) ? route.args[0] : 'overview';
      renderReport(view);
      break;
    case 'company': renderCompany(view); break;
    default: renderHome(view);
  }
  updateAppbar(route.name);
  if (route.name !== 'assess') window.scrollTo(0, 0);
}

function updateAppbar(routeName) {
  const total = answeredCount();
  const steps = {
    setup: hasProfile() ? 'done' : '',
    assess: total >= TOTAL_QUESTIONS ? 'done' : '',
    report: ''
  };
  $$('.journey-step').forEach(el => {
    const s = el.dataset.step;
    el.classList.toggle('current', s === routeName);
    el.classList.toggle('done', steps[s] === 'done' && s !== routeName);
    const num = $('.journey-num', el);
    const idx = { setup: 1, assess: 2, report: 3 }[s];
    num.innerHTML = el.classList.contains('done') ? icon('check', 12) : idx;
  });
  $('#link-company').classList.toggle('active', routeName === 'company');
}

/* ─────────────────────────────────────────────
   Home
   ───────────────────────────────────────────── */
function renderHome(view) {
  const total = answeredCount();
  const inProgress = total > 0 && hasProfile();
  const primary = inProgress
    ? (total >= TOTAL_QUESTIONS
        ? `<a class="btn btn-primary btn-lg" href="#/report">View your report ${icon('arrowRight', 18)}</a>`
        : `<a class="btn btn-primary btn-lg" href="#/assess">Continue assessment ${icon('arrowRight', 18)}</a>`)
    : `<a class="btn btn-primary btn-lg" href="#/setup">Start the assessment ${icon('arrowRight', 18)}</a>`;

  view.innerHTML = `
  <section class="home-hero">
    <div class="wrap home-hero-grid">
      <div class="home-hero-copy">
        <div class="eyebrow eyebrow-accent">Digital &amp; AI Maturity Assessment</div>
        <h1 class="display">How digitally mature is your department?</h1>
        <p class="lede">A 20-minute self-assessment across twelve areas, from strategy and data to cybersecurity and AI. You get a scored report, your strongest and weakest areas, and an optional AI-generated 90-day plan.</p>
        <div class="hero-actions">
          ${primary}
          <button class="btn btn-ghost-light btn-lg" data-action="sample">Try with sample answers</button>
        </div>
        ${inProgress && total < TOTAL_QUESTIONS ? `
        <div class="resume">
          <div class="resume-bar"><span style="width:${(total / TOTAL_QUESTIONS) * 100}%"></span></div>
          <span>${total} of ${TOTAL_QUESTIONS} answered · ${esc(state.profile.department)}</span>
        </div>` : ''}
        <ul class="hero-facts">
          <li>${icon('clock', 16)} About 20 minutes</li>
          <li>${icon('flag', 16)} 60 questions, 12 areas</li>
          <li>${icon('lock', 16)} Answers stay in your browser</li>
        </ul>
      </div>
      <div class="home-hero-visual" aria-hidden="true">
        ${previewCard()}
      </div>
    </div>
  </section>

  <section class="wrap section">
    <div class="section-head">
      <div class="eyebrow">How it works</div>
      <h2 class="h2">Three steps, one honest picture</h2>
    </div>
    <ol class="steps">
      <li class="step">
        <span class="step-num">01</span>
        <h3>Tell us your role</h3>
        <p>Your department and division let us tailor your report and group results across the organisation.</p>
      </li>
      <li class="step">
        <span class="step-num">02</span>
        <h3>Answer 60 questions</h3>
        <p>Each question gives five statements. Pick the one that matches how your team works <em>today</em>, not where you hope to be.</p>
      </li>
      <li class="step">
        <span class="step-num">03</span>
        <h3>Get your report</h3>
        <p>See your maturity profile, where to focus first, and an optional AI adviser that drafts a 90-day plan.</p>
      </li>
    </ol>
  </section>

  <section class="wrap section">
    <div class="section-head split">
      <div>
        <div class="eyebrow">What we measure</div>
        <h2 class="h2">Twelve areas of digital maturity</h2>
      </div>
      <p class="muted">Five questions in each. You can move between areas freely and come back later. Progress saves as you go.</p>
    </div>
    <div class="area-grid">
      ${AREAS.map((a, i) => `
        <div class="area-tile">
          <span class="area-tile-icon">${areaIcon(a.id, 20)}</span>
          <span class="area-tile-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="area-tile-name">${a.name}</span>
        </div>`).join('')}
    </div>
  </section>

  <section class="wrap section">
    <div class="section-head">
      <div class="eyebrow">The scale</div>
      <h2 class="h2">Five levels of maturity</h2>
    </div>
    <div class="scale-cards">
      ${MATURITY_LABELS.map((l, i) => `
        <div class="scale-card">
          <div class="scale-card-bar" style="background:${l.color}"></div>
          <div class="scale-card-num">Level ${i + 1}</div>
          <div class="scale-card-name">${l.label}</div>
          <p>${l.description}</p>
        </div>`).join('')}
    </div>
  </section>

  <section class="wrap section">
    <div class="cta-band">
      <div>
        <h2 class="h2 light">Ready when you are.</h2>
        <p>Be honest rather than generous. The report is only as useful as the answers.</p>
      </div>
      ${primary.replace('btn-primary', 'btn-accent')}
    </div>
  </section>`;
}

function previewCard() {
  const demo = [['Cybersecurity & Digital Risk', 4.2], ['Digital Strategy & Vision', 3.6], ['Data Management & Analytics', 2.8], ['AI & Machine Learning Adoption', 1.8]];
  return `
  <div class="preview-card">
    <div class="preview-head">
      <span class="chip">Sample report</span>
      <span class="muted small">Information Technology</span>
    </div>
    <div class="preview-score">
      <span class="preview-num">3.4</span><span class="preview-of">/5</span>
      <span class="preview-label">Defined</span>
    </div>
    ${scaleBar(3.4, true)}
    <div class="preview-bars">
      ${demo.map(([n, s]) => {
        const m = getMaturityLabel(s);
        return `<div class="pbar"><span class="pbar-name">${n}</span><span class="pbar-track"><span style="width:${(s / 5) * 100}%;background:${m.color}"></span></span><span class="pbar-val">${s.toFixed(1)}</span></div>`;
      }).join('')}
    </div>
    <div class="preview-foot">${icon('sparkles', 14)} AI adviser: “Start with a data-governance council…”</div>
  </div>`;
}

function scaleBar(score, compact = false) {
  return `
  <div class="scale ${compact ? 'scale-compact' : ''}">
    <div class="scale-track">
      ${MATURITY_LABELS.map(l => `<span style="--c:${l.color}"></span>`).join('')}
      ${score > 0 ? `<i class="scale-marker" style="left:${scalePct(score)}%"></i>` : ''}
    </div>
    ${compact ? '' : `<div class="scale-labels">${LEVEL_NAMES.map(n => `<span>${n}</span>`).join('')}</div>`}
  </div>`;
}

/* ─────────────────────────────────────────────
   Setup (profile)
   ───────────────────────────────────────────── */
function renderSetup(view) {
  const p = state.profile;
  view.innerHTML = `
  <section class="wrap narrow setup">
    <a href="#/" class="back-link">${icon('arrowLeft', 16)} Back</a>
    <div class="eyebrow">Step 1 of 3</div>
    <h1 class="h1">Tell us about your role</h1>
    <p class="lede-dark">We use this to tailor your report and to group results in the company view.</p>

    <form id="profile-form" class="form-card" novalidate>
      <div class="field">
        <label for="f-name">Full name</label>
        <input id="f-name" type="text" autocomplete="name" placeholder="e.g. Aisha Bello" value="${esc(p.name)}" required>
      </div>

      <fieldset class="field">
        <legend>Your role</legend>
        <div class="choice-row">
          ${ROLES.map(r => `
            <label class="choice">
              <input type="radio" name="role" value="${r.value}" ${p.role === r.value ? 'checked' : ''} required>
              <span class="choice-box"><strong>${r.code}</strong><small>${r.label}</small></span>
            </label>`).join('')}
        </div>
      </fieldset>

      <div class="field-row">
        <div class="field">
          <label for="f-dept">Department</label>
          <select id="f-dept" required>
            <option value="">Select department…</option>
            ${DEPARTMENTS.map(d => `<option ${p.department === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-div">Division</label>
          <select id="f-div" required ${p.department ? '' : 'disabled'}></select>
        </div>
      </div>

      <p class="form-error hidden" id="form-error">Please fill in every field to continue.</p>

      <div class="form-foot">
        <span class="muted small">${icon('lock', 14)} Stored only in this browser.</span>
        <button type="submit" class="btn btn-primary">Continue to the assessment ${icon('arrowRight', 16)}</button>
      </div>
    </form>
  </section>`;

  const dept = $('#f-dept'), div = $('#f-div');
  const fillDivs = () => {
    const divs = DIVISIONS_BY_DEPT[dept.value] || [];
    div.disabled = !divs.length;
    div.innerHTML = `<option value="">Select division…</option>` + divs.map(d => `<option ${p.division === d ? 'selected' : ''}>${esc(d)}</option>`).join('');
  };
  fillDivs();
  dept.addEventListener('change', fillDivs);

  $('#profile-form').addEventListener('submit', e => {
    e.preventDefault();
    const profile = {
      name: $('#f-name').value.trim(),
      role: ($('input[name="role"]:checked') || {}).value || '',
      department: dept.value,
      division: div.value
    };
    if (!profile.name || !profile.role || !profile.department || !profile.division) {
      $('#form-error').classList.remove('hidden');
      return;
    }
    state.profile = profile;
    store.set('jaiz_profile', profile);
    go('/assess');
  });
}

/* ─────────────────────────────────────────────
   Assessment (one question at a time)
   ───────────────────────────────────────────── */
let assessKeyHandler = null;

function stopAssessKeys() {
  if (assessKeyHandler) document.removeEventListener('keydown', assessKeyHandler);
  assessKeyHandler = null;
}

function renderAssess(view) {
  const { area: ai, q: qi } = state.cursor;
  const area = AREAS[ai];
  const q = area.questions[qi];
  const current = state.answers[q.id];
  const total = answeredCount();
  const isLast = ai === AREAS.length - 1 && qi === area.questions.length - 1;

  history.replaceState(null, '', `#/assess/${ai + 1}/${qi + 1}`);

  view.innerHTML = `
  <div class="assess">
    <aside class="rail">
      <div class="rail-card">
        <div class="rail-who">
          <div class="avatar">${esc(state.profile.name).slice(0, 1).toUpperCase()}</div>
          <div>
            <div class="rail-name">${esc(state.profile.name)}</div>
            <div class="rail-dept">${esc(state.profile.department)}</div>
          </div>
          <a href="#/setup" class="icon-btn sm" title="Edit details" aria-label="Edit details">${icon('edit', 15)}</a>
        </div>
        <div class="rail-progress">
          <div class="rail-progress-top"><span>${total} of ${TOTAL_QUESTIONS} answered</span><span>${Math.round((total / TOTAL_QUESTIONS) * 100)}%</span></div>
          <div class="meter"><span style="width:${(total / TOTAL_QUESTIONS) * 100}%"></span></div>
        </div>
      </div>

      <ol class="rail-areas">
        ${AREAS.map((a, i) => {
          const n = a.questions.filter(x => state.answers[x.id] !== undefined).length;
          const done = n === a.questions.length;
          return `
          <li class="rail-area ${i === ai ? 'current' : ''} ${done ? 'done' : ''}">
            <button data-area="${i}">
              <span class="rail-icon">${done ? icon('check', 14) : areaIcon(a.id, 15)}</span>
              <span class="rail-label">${a.name}</span>
              <span class="rail-count">${n}/${a.questions.length}</span>
            </button>
            ${i === ai ? `<div class="rail-qs">${a.questions.map((x, j) => `
              <button data-q="${j}" class="${j === qi ? 'here' : ''} ${state.answers[x.id] !== undefined ? 'answered' : ''}" aria-label="Question ${j + 1}">${j + 1}</button>`).join('')}
            </div>` : ''}
          </li>`;
        }).join('')}
      </ol>

      <a href="#/report" class="btn btn-outline btn-block">${icon('chart', 16)} ${total >= TOTAL_QUESTIONS ? 'View your report' : 'Preview report so far'}</a>
    </aside>

    <section class="stage">
      <div class="stage-inner fade-in" id="stage">
        <div class="stage-meta">
          <span class="stage-area">${areaIcon(area.id, 16)} Area ${ai + 1} of ${AREAS.length} · ${area.name}</span>
          <div class="segments" aria-hidden="true">${area.questions.map((x, j) => `<span class="${state.answers[x.id] !== undefined ? 'filled' : ''} ${j === qi ? 'here' : ''}"></span>`).join('')}</div>
        </div>

        <div class="q-count">Question ${qi + 1} of ${area.questions.length}</div>
        <h1 class="q-text" id="q-text">${q.text}</h1>
        <p class="q-hint">Choose the statement that best describes how your department works <strong>today</strong>.</p>

        <div class="ladder" role="radiogroup" aria-labelledby="q-text">
          ${q.options.map(opt => {
            const sel = current === opt.level;
            return `
            <button class="rung ${sel ? 'selected' : ''}" role="radio" aria-checked="${sel}" data-val="${opt.level}" style="--lc:${MATURITY_LABELS[opt.level - 1].color}">
              <span class="rung-key">${opt.level}</span>
              <span class="rung-body">
                <span class="rung-level">${LEVEL_NAMES[opt.level - 1]}</span>
                <span class="rung-text">${opt.text}</span>
              </span>
              <span class="rung-check">${icon('check', 16)}</span>
            </button>`;
          }).join('')}
        </div>

        <button class="unsure ${current === 'unsure' ? 'selected' : ''}" data-val="unsure">
          ${icon('help', 16)} Not sure — leave this question out of my score
        </button>

        <div class="stage-nav">
          <button class="btn btn-text" id="btn-prev" ${ai === 0 && qi === 0 ? 'disabled' : ''}>${icon('arrowLeft', 16)} Previous</button>
          <span class="kbd-hint">${icon('keyboard', 15)} Press <kbd>1</kbd>–<kbd>5</kbd> to answer, <kbd>←</kbd> <kbd>→</kbd> to move</span>
          ${isLast
            ? `<a class="btn btn-primary" href="#/report">See your report ${icon('arrowRight', 16)}</a>`
            : `<button class="btn ${current !== undefined ? 'btn-primary' : 'btn-outline'}" id="btn-next">${current !== undefined ? 'Next' : 'Skip for now'} ${icon('arrowRight', 16)}</button>`}
        </div>
      </div>
    </section>
  </div>`;

  // Rail navigation
  $$('.rail-area > button', view).forEach(b => b.addEventListener('click', () => {
    const idx = +b.dataset.area;
    const firstOpen = AREAS[idx].questions.findIndex(x => state.answers[x.id] === undefined);
    moveTo(idx, firstOpen === -1 ? 0 : firstOpen);
  }));
  $$('.rail-qs button', view).forEach(b => b.addEventListener('click', () => moveTo(ai, +b.dataset.q)));

  // Answers
  $$('.rung, .unsure', view).forEach(b => b.addEventListener('click', () => answer(b.dataset.val)));
  $('#btn-prev', view)?.addEventListener('click', () => step(-1));
  $('#btn-next', view)?.addEventListener('click', () => step(1));

  assessKeyHandler = (e) => {
    if (e.target.matches('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-5]$/.test(e.key)) { e.preventDefault(); answer(e.key); }
    else if (e.key === '0') { e.preventDefault(); answer('unsure'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  document.addEventListener('keydown', assessKeyHandler);
}

function moveTo(area, q) {
  state.cursor = { area, q };
  renderAssess($('#view'));
  updateAppbar('assess');
  if (window.innerWidth < 900) $('#stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function step(dir) {
  let { area, q } = state.cursor;
  q += dir;
  if (q < 0) { area -= 1; if (area < 0) return; q = AREAS[area].questions.length - 1; }
  if (q >= AREAS[area].questions.length) {
    area += 1; q = 0;
    if (area >= AREAS.length) return go('/report');
  }
  moveTo(area, q);
}

function answer(raw) {
  const { area, q } = state.cursor;
  const qid = AREAS[area].questions[q].id;
  state.answers[qid] = raw === 'unsure' ? 'unsure' : parseInt(raw, 10);
  store.set('jaiz_answers', state.answers);

  // Show the selection, then auto-advance
  $$('.rung, .unsure').forEach(b => {
    const on = b.dataset.val === String(raw);
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
  });
  clearTimeout(answer._t);
  const isLast = area === AREAS.length - 1 && q === AREAS[area].questions.length - 1;
  answer._t = setTimeout(() => {
    if (parseRoute().name !== 'assess') return;
    if (isLast) { renderAssess($('#view')); updateAppbar('assess'); }
    else step(1);
  }, 260);
}

/* ─────────────────────────────────────────────
   Report
   ───────────────────────────────────────────── */
function renderReport(view) {
  const total = answeredCount();
  if (total === 0) {
    view.innerHTML = `
    <section class="wrap narrow empty">
      <div class="empty-icon">${icon('chart', 28)}</div>
      <h1 class="h1">Your report appears here</h1>
      <p class="lede-dark">Answer a few questions and your maturity profile builds up as you go.</p>
      <div class="hero-actions center">
        <a href="${hasProfile() ? '#/assess' : '#/setup'}" class="btn btn-primary">Start the assessment ${icon('arrowRight', 16)}</a>
        <button class="btn btn-outline" data-action="sample">Try with sample answers</button>
      </div>
    </section>`;
    return;
  }

  const { areaScores, overall, maturity } = results();
  const company = companyResults();
  const p = state.profile;
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  view.innerHTML = `
  <section class="report-hero">
    <div class="wrap">
      <div class="report-hero-top">
        <div>
          <div class="eyebrow eyebrow-accent">Digital maturity report · ${date}</div>
          <div class="report-who">${esc(p.name || 'Anonymous')} <span>·</span> ${esc(p.role || '')} <span>·</span> ${esc(p.department || '')}${p.division ? ` <span>·</span> ${esc(p.division)}` : ''}</div>
        </div>
        <div class="report-actions">
          <div class="menu">
            <button class="btn btn-ghost-light" id="btn-export" aria-haspopup="true">${icon('download', 16)} Export</button>
            <div class="menu-pop right hidden" id="export-pop" role="menu">
              <button role="menuitem" data-export="pdf">${icon('file', 16)} PDF report <small>Scores, chart, answers, AI report</small></button>
              <button role="menuitem" data-export="png">${icon('image', 16)} Radar chart (PNG) <small>For slides</small></button>
              <button role="menuitem" data-export="csv">${icon('table', 16)} Spreadsheet (CSV) <small>Scores and answers</small></button>
              <button role="menuitem" data-export="copy">${icon('copy', 16)} Copy summary <small>For email or chat</small></button>
            </div>
          </div>
          <button class="btn btn-accent" id="btn-submit">${icon('building', 16)} Add to company view</button>
        </div>
      </div>

      <div class="report-hero-main">
        <div class="big-score">
          <span class="big-num">${fmt(overall)}</span><span class="big-of">/5</span>
        </div>
        <div class="report-verdict">
          <div class="verdict-label">${maturity.label}</div>
          <p>${maturity.description}</p>
          ${scaleBar(overall)}
        </div>
      </div>
    </div>
  </section>

  <div class="wrap report-body">
    <div class="tabs" role="tablist">
      <a href="#/report" role="tab" class="tab ${state.reportTab === 'overview' ? 'active' : ''}">Overview</a>
      <a href="#/report/adviser" role="tab" class="tab ${state.reportTab === 'adviser' ? 'active' : ''}">${icon('sparkles', 15)} AI adviser</a>
      <a href="#/report/answers" role="tab" class="tab ${state.reportTab === 'answers' ? 'active' : ''}">Your answers</a>
    </div>

    ${total < TOTAL_QUESTIONS ? `
    <div class="notice">
      ${icon('help', 18)}
      <span>You've answered <strong>${total} of ${TOTAL_QUESTIONS}</strong> questions. Scores cover only the areas you've answered.</span>
      <a href="#/assess" class="btn btn-sm btn-outline">Continue ${icon('arrowRight', 14)}</a>
    </div>` : ''}

    <div class="tab-panel ${state.reportTab === 'overview' ? '' : 'offstage'}" id="panel-overview">${overviewPanel(areaScores, overall, company)}</div>
    <div class="tab-panel ${state.reportTab === 'adviser' ? '' : 'offstage'}" id="panel-adviser">${adviserPanel()}</div>
    <div class="tab-panel ${state.reportTab === 'answers' ? '' : 'offstage'}" id="panel-answers">${answersPanel()}</div>
  </div>`;

  createRadarChart('radar-chart', areaScores, company.company ? company.company.areaScores : null);

  // Switch tabs in place so the chart and chat history survive
  $$('.tab', view).forEach(t => t.addEventListener('click', (e) => {
    e.preventDefault();
    const name = t.getAttribute('href').split('/')[2] || 'overview';
    state.reportTab = name;
    history.replaceState(null, '', t.getAttribute('href'));
    $$('.tab', view).forEach(x => x.classList.toggle('active', x === t));
    ['overview', 'adviser', 'answers'].forEach(p => $(`#panel-${p}`).classList.toggle('offstage', p !== name));
    if (name === 'overview') getRadarChart()?.resize();
  }));

  bindOverview(areaScores, company);
  bindAdviser();
  bindReportActions();
}

function overviewPanel(areaScores, overall, company) {
  const top = getTopAreas(areaScores);
  const bottom = getBottomAreas(areaScores);
  const insightItem = (a, kind) => `
    <li class="insight-row">
      <span class="insight-icon ${kind}">${areaIcon(a.id, 18)}</span>
      <span class="insight-name">${a.name}</span>
      <span class="insight-score">${fmt(a.score)}</span>
    </li>`;

  return `
  <div class="card insight-card">
    <div class="insight-quote">${icon('sparkles', 18)}</div>
    <p>${esc(generateStandoutText(areaScores, overall))}</p>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>${icon('trendUp', 18)} Strongest areas</h3></div>
      <ul class="insight-list">${top.map(a => insightItem(a, 'good')).join('') || '<li class="muted">Not enough answers yet.</li>'}</ul>
    </div>
    <div class="card">
      <div class="card-head"><h3>${icon('target', 18)} Where to focus first</h3></div>
      <ul class="insight-list">${bottom.map(a => insightItem(a, 'focus')).join('') || '<li class="muted">Not enough answers yet.</li>'}</ul>
    </div>
  </div>

  <div class="grid-report">
    <div class="card">
      <div class="card-head">
        <h3>Maturity profile</h3>
        <span class="muted small">${company.company ? 'Compared with the company average' : 'Scored 0–5 per area'}</span>
      </div>
      <div class="radar-wrap"><canvas id="radar-chart"></canvas></div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3>Scores by area</h3>
        <div class="seg-toggle" role="group" aria-label="Sort">
          <button data-sort="score" class="${state.sortByScore ? 'on' : ''}">By score</button>
          <button data-sort="framework" class="${state.sortByScore ? '' : 'on'}">By area</button>
        </div>
      </div>
      <div id="area-bars">${areaBars(areaScores, company)}</div>
      ${company.company ? `<div class="bars-legend"><span><i class="lg-bar"></i> Your department</span><span><i class="lg-dot"></i> Company average</span></div>` : ''}
    </div>
  </div>`;
}

function areaBars(areaScores, company) {
  const companyById = Object.fromEntries((company.company?.areaScores || []).map(a => [a.id, a.score]));
  const list = state.sortByScore ? [...areaScores].sort((a, b) => b.score - a.score) : areaScores;
  return `
  <div class="bars-axis"><span></span><div>${[0, 1, 2, 3, 4, 5].map(n => `<span style="left:${n * 20}%">${n}</span>`).join('')}</div><span></span></div>
  <ul class="bars">
    ${list.map(a => {
      const cAvg = companyById[a.id];
      return `
      <li class="bar-row">
        <span class="bar-name">${areaIcon(a.id, 15)} ${a.name}</span>
        <span class="bar-track">
          ${[1, 2, 3, 4].map(n => `<i class="tick" style="left:${n * 20}%"></i>`).join('')}
          ${a.score > 0 ? `<span class="bar-fill" style="width:${(a.score / 5) * 100}%;background:${a.maturity.color}"></span>` : `<span class="bar-empty">Not assessed</span>`}
          ${cAvg ? `<i class="bar-dot" style="left:${(cAvg / 5) * 100}%" title="Company average ${cAvg}"></i>` : ''}
        </span>
        <span class="bar-val">${fmt(a.score)}</span>
      </li>`;
    }).join('')}
  </ul>`;
}

function bindOverview(areaScores, company) {
  $$('.seg-toggle button').forEach(b => b.addEventListener('click', () => {
    state.sortByScore = b.dataset.sort === 'score';
    $$('.seg-toggle button').forEach(x => x.classList.toggle('on', x === b));
    $('#area-bars').innerHTML = areaBars(areaScores, company);
  }));
}

function answersPanel() {
  return `
  <div class="answers">
    ${AREAS.map((a, ai) => `
      <section class="card answers-area">
        <div class="card-head"><h3>${areaIcon(a.id, 18)} ${a.name}</h3></div>
        <ol class="answers-list">
          ${a.questions.map((q, qi) => {
            const v = state.answers[q.id];
            const opt = typeof v === 'number' ? q.options.find(o => o.level === v) : null;
            return `
            <li>
              <div class="answers-q">${q.text}</div>
              <div class="answers-a">
                ${opt ? `<span class="level-pill"><span class="level-dot" style="background:${MATURITY_LABELS[v - 1].color}"></span>Level ${v} · ${LEVEL_NAMES[v - 1]}</span><span class="answers-text">${opt.text}</span>`
                      : `<span class="level-pill muted">${v === 'unsure' ? 'Not sure' : 'Not answered'}</span>`}
                <a href="#/assess/${ai + 1}/${qi + 1}" class="answers-edit">${icon('edit', 14)} Change</a>
              </div>
            </li>`;
          }).join('')}
        </ol>
      </section>`).join('')}
  </div>`;
}

function bindReportActions() {
  const exportBtn = $('#btn-export'), pop = $('#export-pop');
  exportBtn.addEventListener('click', (e) => { e.stopPropagation(); pop.classList.toggle('hidden'); });

  $$('[data-export]').forEach(b => b.addEventListener('click', async () => {
    pop.classList.add('hidden');
    const { areaScores, overall, maturity } = results();
    getRadarChart()?.resize();
    switch (b.dataset.export) {
      case 'pdf': await downloadPDF(state.profile, areaScores, overall, maturity.label, state.aiReport); break;
      case 'png': downloadPNG(); break;
      case 'csv': downloadCSV(state.profile, areaScores); break;
      case 'copy': copySummary(state.profile, areaScores, overall, maturity.label); toast('Summary copied to clipboard'); break;
    }
  }));

  $('#btn-submit').addEventListener('click', submitAssessment);
}

function submitAssessment() {
  if (answeredCount() === 0) return toast('Answer some questions first');
  const all = store.get('jaiz_all_assessments', []);
  all.push({ id: Date.now(), timestamp: new Date().toISOString(), profile: { ...state.profile }, answers: { ...state.answers } });
  store.set('jaiz_all_assessments', all);
  toast(`Added to company view · ${all.length} assessment${all.length === 1 ? '' : 's'} recorded`);
  if (parseRoute().name === 'company') render();
}

/* ─────────────────────────────────────────────
   AI adviser
   ───────────────────────────────────────────── */
const SUGGESTIONS = [
  'What should we do first?',
  'Which AI use cases fit my department?',
  'How do we move from Defined to Managed?',
  'What are the risks of our weakest area?'
];

function adviserPanel() {
  const hasKey = !!state.apiKey;
  return `
  <div class="adviser">
    <div class="card adviser-main">
      <div class="card-head">
        <div>
          <h3>${icon('sparkles', 18)} Advisory report</h3>
          <p class="muted small">Three priorities, a 90-day plan, AI use cases for ${esc(state.profile.department || 'your department')}, and quick wins.</p>
        </div>
        <div class="adviser-btns">
          <button class="btn btn-primary" id="btn-generate" ${hasKey ? '' : 'disabled'}>${icon(state.aiReport ? 'refresh' : 'sparkles', 16)} ${state.aiReport ? 'Regenerate' : 'Generate report'}</button>
          <button class="btn btn-outline danger hidden" id="btn-stop">${icon('stop', 14)} Stop</button>
        </div>
      </div>

      <div class="key-box ${hasKey ? 'collapsed' : ''}" id="key-box">
        ${hasKey ? `
          <span class="muted small">${icon('key', 14)} Gemini key saved in this browser</span>
          <button class="btn btn-text btn-sm" id="btn-change-key">Change</button>` : `
          <div class="key-intro">
            <strong>${icon('key', 16)} Connect Google Gemini</strong>
            <p class="muted small">The adviser sees only your scores and profile, never your individual answers. Your key is stored in this browser.</p>
          </div>
          <div class="key-row">
            <input type="password" id="gemini-api-key" placeholder="Paste your Gemini API key" autocomplete="off">
            <button class="btn btn-primary" id="btn-save-key">Save key</button>
          </div>`}
      </div>

      <div class="ai-report" id="ai-report">
        ${state.aiReport ? marked.parse(state.aiReport) : `
        <div class="ai-empty">
          <div class="ai-empty-grid">
            <div><span>01</span>Three priority recommendations</div>
            <div><span>02</span>A month-by-month 90-day plan</div>
            <div><span>03</span>AI use cases for your department</div>
            <div><span>04</span>Quick wins for this quarter</div>
          </div>
        </div>`}
      </div>
      <p class="disclaimer">AI-generated. Check anything important before acting on it.</p>
    </div>

    <aside class="card chat">
      <div class="card-head"><h3>Ask about your results</h3><button class="btn btn-text btn-sm" id="btn-chat-clear">Clear</button></div>
      <div class="chat-log" id="chat-log">
        <div class="chat-suggest">
          ${SUGGESTIONS.map(s => `<button class="chip-btn" data-suggest="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
      </div>
      <form class="chat-input" id="chat-form">
        <input type="text" id="chat-input" placeholder="${hasKey ? 'Ask a follow-up question…' : 'Add a Gemini key to chat'}" ${hasKey ? '' : 'disabled'}>
        <button class="icon-btn filled" type="submit" aria-label="Send" ${hasKey ? '' : 'disabled'}>${icon('send', 16)}</button>
      </form>
    </aside>
  </div>`;
}

function bindAdviser() {
  const rerender = () => { $('#panel-adviser').innerHTML = adviserPanel(); bindAdviser(); };

  $('#btn-save-key')?.addEventListener('click', () => {
    const v = $('#gemini-api-key').value.trim();
    if (!v) { $('#gemini-api-key').classList.add('shake'); setTimeout(() => $('#gemini-api-key')?.classList.remove('shake'), 500); return; }
    state.apiKey = v;
    localStorage.setItem('jaiz_api_key', v);
    rerender();
  });
  $('#btn-change-key')?.addEventListener('click', () => {
    state.apiKey = '';
    localStorage.removeItem('jaiz_api_key');
    rerender();
  });

  const genBtn = $('#btn-generate'), stopBtn = $('#btn-stop'), out = $('#ai-report');
  genBtn?.addEventListener('click', async () => {
    const { areaScores, overall, maturity } = results();
    genBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    out.innerHTML = '<div class="loading-pulse">Drafting your advisory report…</div>';
    try {
      const report = await generateReport(state.apiKey, state.profile, areaScores, overall, maturity.label,
        (chunk, full) => { out.innerHTML = marked.parse(full); });
      if (report) {
        state.aiReport = report;
        localStorage.setItem('jaiz_ai_report', report);
      }
    } catch (err) {
      out.innerHTML = `<div class="error-message">${esc(err.message)}</div>`;
    }
    genBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  });
  stopBtn?.addEventListener('click', () => {
    stopGeneration();
    genBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  });

  const log = $('#chat-log'), input = $('#chat-input');
  const send = async (question) => {
    if (!question || !state.apiKey) return;
    $('.chat-suggest', log)?.remove();
    const { areaScores, overall, maturity } = results();
    log.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(question)}</div>`);
    const reply = document.createElement('div');
    reply.className = 'msg assistant';
    reply.innerHTML = '<span class="loading-dots">Thinking</span>';
    log.appendChild(reply);
    log.scrollTop = log.scrollHeight;
    try {
      await askFollowUp(state.apiKey, question, state.profile, areaScores, overall, maturity.label,
        (chunk, full) => { reply.innerHTML = marked.parse(full); log.scrollTop = log.scrollHeight; });
    } catch (err) {
      reply.innerHTML = `<span class="error-message">${esc(err.message)}</span>`;
    }
  };

  $('#chat-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    input.value = '';
    send(q);
  });
  $$('[data-suggest]').forEach(b => b.addEventListener('click', () => send(b.dataset.suggest)));
  $('#btn-chat-clear')?.addEventListener('click', () => { clearConversation(); rerender(); });
}

/* ─────────────────────────────────────────────
   Company view
   ───────────────────────────────────────────── */
function renderCompany(view) {
  const data = companyResults();
  const head = `
  <section class="page-head">
    <div class="wrap page-head-inner">
      <div>
        <div class="eyebrow">Company view</div>
        <h1 class="h1">Digital maturity across the organisation</h1>
        <p class="lede-dark">Combined results from every assessment submitted in this browser, grouped by department.</p>
      </div>
      <div class="page-head-actions">
        ${answeredCount() ? `<button class="btn btn-primary" id="btn-submit-company">${icon('upload', 16)} Add my assessment</button>` : ''}
        ${data.all.length ? `<button class="btn btn-text danger" id="btn-clear-company">${icon('trash', 15)} Clear company data</button>` : ''}
      </div>
    </div>
  </section>`;

  if (!data.all.length) {
    view.innerHTML = head + `
    <section class="wrap narrow empty">
      <div class="empty-icon">${icon('building', 28)}</div>
      <h2 class="h2">No assessments submitted yet</h2>
      <p class="lede-dark">When colleagues submit their assessments, department scores and a bank-wide heatmap will appear here.</p>
      <div class="hero-actions center">
        ${answeredCount() ? '' : `<a href="#/setup" class="btn btn-primary">Take the assessment</a>`}
        <button class="btn btn-outline" id="btn-demo">Load demo data</button>
      </div>
    </section>`;
    bindCompany();
    return;
  }

  const { departments, company } = data;
  const scored = company.areaScores.filter(a => a.score > 0);
  const best = [...scored].sort((a, b) => b.score - a.score)[0];
  const worst = [...scored].sort((a, b) => a.score - b.score)[0];
  const depts = [...departments].sort((a, b) => b.overall - a.overall);

  view.innerHTML = head + `
  <div class="wrap company">
    <div class="kpis">
      <div class="kpi kpi-hero">
        <div class="kpi-label">Company score</div>
        <div class="kpi-value">${fmt(company.overall)}<small>/5</small></div>
        ${levelDot(company.maturity)}
      </div>
      <div class="kpi">
        <div class="kpi-label">Respondents</div>
        <div class="kpi-value">${company.totalRespondents}</div>
        <div class="muted small">across ${departments.length} department${departments.length === 1 ? '' : 's'}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Strongest area</div>
        <div class="kpi-area">${best ? areaIcon(best.id, 18) + ' ' + best.name : '—'}</div>
        <div class="muted small">${best ? fmt(best.score) + ' average' : ''}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Biggest gap</div>
        <div class="kpi-area">${worst ? areaIcon(worst.id, 18) + ' ' + worst.name : '—'}</div>
        <div class="muted small">${worst ? fmt(worst.score) + ' average' : ''}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h3>Heatmap by department</h3>
          <p class="muted small">Average score per area. Darker means more mature.</p>
        </div>
        <div class="heat-legend">
          <span>1</span>${[1, 2, 3, 4, 5].map(n => `<i style="background:${heatColor(n).bg}"></i>`).join('')}<span>5</span>
        </div>
      </div>
      <div class="heat-scroll">
        <table class="heat">
          <thead>
            <tr>
              <th class="heat-dept">Department</th>
              <th class="heat-n">n</th>
              ${AREAS.map(a => `<th title="${a.name}"><span class="heat-col">${areaIcon(a.id, 15)}<span>${SHORT_NAMES[a.id]}</span></span></th>`).join('')}
              <th class="heat-overall">Overall</th>
            </tr>
          </thead>
          <tbody>
            <tr class="heat-company">
              <td class="heat-dept">Company average</td>
              <td class="heat-n">${company.totalRespondents}</td>
              ${company.areaScores.map(a => heatCell(a.score)).join('')}
              ${heatCell(company.overall, true)}
            </tr>
            ${depts.map(d => `
            <tr>
              <td class="heat-dept">${esc(d.name)}</td>
              <td class="heat-n">${d.respondents}</td>
              ${d.areaScores.map(a => heatCell(a.score)).join('')}
              ${heatCell(d.overall, true)}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3>Department ranking</h3><span class="muted small">Overall score</span></div>
      <ul class="rank">
        ${depts.map((d, i) => `
        <li>
          <span class="rank-pos">${i + 1}</span>
          <span class="rank-name">${esc(d.name)}<small>${d.respondents} respondent${d.respondents === 1 ? '' : 's'}</small></span>
          <span class="bar-track"><span class="bar-fill" style="width:${(d.overall / 5) * 100}%;background:${d.maturity.color}"></span>
            <i class="bar-dot" style="left:${(company.overall / 5) * 100}%" title="Company average"></i></span>
          <span class="rank-score">${fmt(d.overall)}</span>
          ${levelDot(d.maturity)}
        </li>`).join('')}
      </ul>
      <div class="bars-legend"><span><i class="lg-dot"></i> Company average (${fmt(company.overall)})</span></div>
    </div>
  </div>`;
  bindCompany();
}

function heatCell(score, strong = false) {
  const c = heatColor(score);
  return `<td class="heat-cell ${strong ? 'strong' : ''}" style="background:${c.bg};color:${c.fg}">${fmt(score)}</td>`;
}

function bindCompany() {
  $('#btn-submit-company')?.addEventListener('click', submitAssessment);
  $('#btn-clear-company')?.addEventListener('click', () => {
    if (confirm('Remove all submitted assessments from the company view in this browser?')) {
      localStorage.removeItem('jaiz_all_assessments');
      render();
    }
  });
  $('#btn-demo')?.addEventListener('click', () => {
    const all = [];
    DEPARTMENTS.slice(0, 9).forEach((dept, di) => {
      const bias = [0.6, -0.3, 1.0, 0.8, 0.2, -0.1, -0.6, 0.1, -0.2][di];
      const n = 1 + (di % 3);
      for (let r = 0; r < n; r++) {
        const answers = {};
        AREAS.forEach((a, ai) => a.questions.forEach(q => {
          const v = 2.8 + bias + Math.sin(ai * 1.7 + di) * 0.9 + (Math.random() - 0.5) * 1.4;
          answers[q.id] = Math.max(1, Math.min(5, Math.round(v)));
        }));
        all.push({ id: Date.now() + di * 10 + r, timestamp: new Date().toISOString(),
          profile: { name: `Demo respondent ${r + 1}`, role: 'Other', department: dept, division: DIVISIONS_BY_DEPT[dept][0] }, answers });
      }
    });
    store.set('jaiz_all_assessments', all);
    render();
  });
}

/* ─────────────────────────────────────────────
   Global chrome: app bar menu, sample data, load/clear
   ───────────────────────────────────────────── */
function setupChrome() {
  $('#link-company').innerHTML = `${icon('building', 16)}<span>Company view</span>`;
  $('#btn-menu').innerHTML = icon('more', 18);
  const labels = {
    save: `${icon('save', 16)} Save answers to file`,
    load: `${icon('upload', 16)} Load answers from file`,
    sample: `${icon('sparkles', 16)} Fill with sample answers`,
    clear: `${icon('trash', 16)} Clear everything`
  };
  $$('#menu-pop [data-action]').forEach(b => { b.innerHTML = labels[b.dataset.action]; });

  const menuBtn = $('#btn-menu'), pop = $('#menu-pop');
  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = pop.classList.toggle('hidden') === false;
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', () => {
    $$('.menu-pop').forEach(p => p.classList.add('hidden'));
    menuBtn.setAttribute('aria-expanded', 'false');
  });

  // Delegated actions (menu items and in-page buttons share these)
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'save': saveAnswers(); break;
      case 'load': $('#load-file-input').click(); break;
      case 'sample': loadSample(); break;
      case 'clear':
        if (confirm('This clears your answers, profile, AI report and saved key from this browser. Continue?')) {
          clearEverything();
          clearConversation();
          loadState();
          go('/');
        }
        break;
    }
  });

  $('#load-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await loadAnswers(file);
      loadState();
      toast('Answers loaded');
      go('/report');
    } catch (err) {
      toast('Could not load file: ' + err.message);
    }
    e.target.value = '';
  });
}

function loadSample() {
  state.profile = { name: 'Sample User', role: 'HOD (Department)', department: 'Information Technology', division: 'Application Development' };
  store.set('jaiz_profile', state.profile);
  const answers = {};
  AREAS.forEach(a => a.questions.forEach(q => { answers[q.id] = Math.floor(Math.random() * 3) + 2; }));
  state.answers = answers;
  store.set('jaiz_answers', answers);
  state.cursor = firstUnanswered();
  go('/report');
}

/* ─────────────────────────────────────────────
   Boot
   ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  setupChrome();
  window.addEventListener('hashchange', render);
  render();
});
