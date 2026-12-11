import { AREAS } from './questions.js';
import { MATURITY_LABELS, calculateAreaScores, calculateOverallScore, getTopAreas, getBottomAreas, generateStandoutText, getMaturityLabel, aggregateAssessments } from './scoring.js';
import { createRadarChart, getRadarChart } from './charts.js';
import { generateReport, askFollowUp, stopGeneration, clearConversation } from './ai-adviser.js';
import { downloadPDF, downloadPNG, downloadCSV, copySummary, saveAnswers, loadAnswers, clearEverything } from './export.js';
import { DEPARTMENTS, DIVISIONS_BY_DEPT, LEGACY_CATEGORIES, categoryLabel, personLabel } from './org.js';
import { icon, areaIcon } from './icons.js';

/* ─────────────────────────────────────────────
   Constants & state
   ───────────────────────────────────────────── */
const TOTAL_QUESTIONS = AREAS.reduce((n, a) => n + a.questions.length, 0);
const LEVEL_NAMES = MATURITY_LABELS.map(l => l.label);
const FINISH = AREAS.length;      // cursor.area === FINISH is the closing comments step
const COMMENTS_MAX = 4000;
const SHORT_NAMES = {
  'digital-strategy': 'Strategy', 'data-analytics': 'Data', 'customer-experience': 'Customer',
  'process-automation': 'Automation', 'ai-ml': 'AI & ML', 'cybersecurity': 'Cyber',
  'digital-skills': 'Skills', 'digital-culture': 'Culture', 'tech-infrastructure': 'Infra & Cloud',
  'innovation': 'Innovation', 'regtech': 'RegTech', 'digital-products': 'Products'
};
const ROLES = [
  { value: 'MD', code: 'MD', label: 'Managing Director' },
  { value: 'ED', code: 'ED', label: 'Executive Director' },
  { value: 'HOD', code: 'HOD', label: 'Head of Division' },
  { value: 'HOG', code: 'HOG', label: 'Head of Group' },
  { value: 'Other', code: 'Other', label: 'Any other role' }
];


const store = {
  get: (k, fallback) => { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  raw: (k) => localStorage.getItem(k)
};

const state = {
  answers: {},
  profile: {},
  comments: '',
  aiReport: null,
  cursor: { area: 0, q: 0 },
  reportTab: 'overview',
  sortByScore: true,
  generating: false
};

function loadState() {
  state.answers = store.get('jaiz_answers', {});
  state.profile = store.get('jaiz_profile', {});
  if (LEGACY_CATEGORIES[state.profile.role]) state.profile.role = LEGACY_CATEGORIES[state.profile.role];
  const subs = store.get('jaiz_all_assessments', []);
  if (subs.some(a => LEGACY_CATEGORIES[a.profile?.role])) {
    subs.forEach(a => { if (LEGACY_CATEGORIES[a.profile?.role]) a.profile.role = LEGACY_CATEGORIES[a.profile.role]; });
    store.set('jaiz_all_assessments', subs);
  }
  state.comments = store.raw('jaiz_comments') || '';
  state.aiReport = store.raw('jaiz_ai_report') || null;
  state.cursor = firstUnanswered();
}

const answeredCount = () => Object.keys(state.answers).filter(k => state.answers[k] !== undefined).length;
const hasProfile = () => !!(state.profile.title || state.profile.name);
// Company view is limited to the Managing Director (UI-only: there is no login, so this is not real access control)
const isMD = () => state.profile.role === 'MD';
// EDs and Heads of Division see their own department; the MD sees every department
const canSeeDepartment = () => isMD() || ['ED', 'HOD'].includes(state.profile.role);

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
      if (route.args[0] === 'finish') state.cursor = { area: FINISH, q: 0 };
      else if (route.args.length === 2) {
        const a = +route.args[0] - 1, q = +route.args[1] - 1;
        if (AREAS[a]?.questions[q]) state.cursor = { area: a, q };
      }
      renderAssess(view);
      break;
    case 'report':
      state.reportTab = ['overview', 'adviser', 'answers'].includes(route.args[0]) ? route.args[0] : 'overview';
      renderReport(view);
      break;
    case 'company': isMD() ? renderCompany(view) : renderRestricted(view, 'company'); break;
    case 'department': return go('/division' + (route.args[0] ? '/' + route.args[0] : ''));
    case 'division':
      if (isMD() && !route.args[0] && !state.profile.department) return go('/company');
      if (canSeeDepartment() && (state.profile.department || isMD())) renderDepartment(view, decodeURIComponent(route.args[0] || ''));
      else renderRestricted(view, 'division');
      break;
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
  const link = $('#link-company');
  if (isMD()) {
    link.href = '#/company';
    link.innerHTML = `${icon('building', 16)}<span>Company view</span>`;
  } else {
    link.href = '#/division';
    link.innerHTML = `${icon('users', 16)}<span>Division view</span>`;
  }
  link.classList.toggle('active', routeName === 'company' || routeName === 'division');
  link.classList.toggle('hidden', !canSeeDepartment());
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
        <h1 class="display">How digitally mature is your division?</h1>
        <p class="lede">A 20-minute self-assessment across twelve areas, from strategy and data to cybersecurity and AI. You get a scored report, your strongest and weakest areas, and an optional AI-generated 90-day plan.</p>
        <div class="hero-actions">
          ${primary}
          <button class="btn btn-ghost-light btn-lg" data-action="sample">Try with sample answers</button>
        </div>
        ${inProgress && total < TOTAL_QUESTIONS ? `
        <div class="resume">
          <div class="resume-bar"><span style="width:${(total / TOTAL_QUESTIONS) * 100}%"></span></div>
          <span>${total} of ${TOTAL_QUESTIONS} answered${state.profile.department ? ` · ${esc(state.profile.department)}` : ''}</span>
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
        <p>Your division and group let us tailor your report and group results across the organisation.</p>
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
      <span class="muted small">Technology</span>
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
        <label for="f-title">Your role</label>
        <input id="f-title" type="text" autocomplete="organization-title" placeholder="Enter your role, e.g. Relationship Manager" value="${esc(p.title || '')}" required>
      </div>

      <fieldset class="field">
        <legend>Select category</legend>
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
          <label for="f-dept">Division <span class="optional-tag hidden">Optional for MD</span></label>
          <select id="f-dept">
            <option value="">Select division…</option>
            ${DEPARTMENTS.map(d => `<option ${p.department === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-div">Group <span class="optional-tag hidden">Optional for MD</span></label>
          <select id="f-div" ${p.department ? '' : 'disabled'}></select>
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
    div.innerHTML = `<option value="">Select group…</option>` + divs.map(d => `<option ${p.division === d ? 'selected' : ''}>${esc(d)}</option>`).join('');
  };
  fillDivs();
  dept.addEventListener('change', fillDivs);

  // Department and division are optional when the role is MD
  const selectedRole = () => ($('input[name="role"]:checked') || {}).value || '';
  const syncOptional = () => {
    const optional = selectedRole() === 'MD';
    $$('.optional-tag').forEach(t => t.classList.toggle('hidden', !optional));
    $('#form-error').classList.add('hidden');
  };
  syncOptional();
  $$('input[name="role"]').forEach(r => r.addEventListener('change', syncOptional));

  $('#profile-form').addEventListener('submit', e => {
    e.preventDefault();
    const profile = {
      title: $('#f-title').value.trim(),
      role: ($('input[name="role"]:checked') || {}).value || '',
      department: dept.value,
      division: div.value
    };
    const needsDept = profile.role !== 'MD';
    if (!profile.title || !profile.role || (needsDept && (!profile.department || !profile.division))) {
      $('#form-error').textContent = needsDept
        ? 'Please fill in every field to continue.'
        : 'Please enter your role to continue.';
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
  const finishing = ai === FINISH;

  history.replaceState(null, '', finishing ? '#/assess/finish' : `#/assess/${ai + 1}/${qi + 1}`);

  view.innerHTML = `
  <div class="assess">
    ${railHTML(ai, qi)}
    <section class="stage">${finishing ? finishStage() : questionStage(ai, qi)}</section>
  </div>`;

  // Rail navigation
  $$('[data-area]', view).forEach(b => b.addEventListener('click', () => {
    const idx = +b.dataset.area;
    const firstOpen = AREAS[idx].questions.findIndex(x => state.answers[x.id] === undefined);
    moveTo(idx, firstOpen === -1 ? 0 : firstOpen);
  }));
  $$('.rail-qs button', view).forEach(b => b.addEventListener('click', () => moveTo(ai, +b.dataset.q)));
  $('[data-finish]', view)?.addEventListener('click', () => moveTo(FINISH, 0));

  $('#btn-prev', view)?.addEventListener('click', () => step(-1));
  $('#btn-next', view)?.addEventListener('click', () => step(1));

  if (finishing) {
    const box = $('#comments', view), count = $('#comments-count', view), saved = $('#comments-saved', view);
    box.addEventListener('input', () => {
      state.comments = box.value;
      if (box.value.trim()) localStorage.setItem('jaiz_comments', box.value);
      else localStorage.removeItem('jaiz_comments');
      count.textContent = `${box.value.length} / ${COMMENTS_MAX}`;
      saved.textContent = 'Saved';
      clearTimeout(box._t);
      box._t = setTimeout(() => { saved.textContent = 'Saved automatically'; }, 1200);
      $('.rail-finish')?.classList.toggle('done', !!box.value.trim());
    });
  } else {
    $$('.rung, .unsure', view).forEach(b => b.addEventListener('click', () => answer(b.dataset.val)));
  }

  assessKeyHandler = (e) => {
    if (e.target.matches('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!finishing && /^[1-5]$/.test(e.key)) { e.preventDefault(); answer(e.key); }
    else if (!finishing && e.key === '0') { e.preventDefault(); answer('unsure'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  document.addEventListener('keydown', assessKeyHandler);
}

function railHTML(ai, qi) {
  const total = answeredCount();
  const hasComments = !!(state.comments || '').trim();
  return `
    <aside class="rail">
      <div class="rail-card">
        <div class="rail-who">
          <div class="avatar">${esc(personLabel(state.profile).slice(0, 1).toUpperCase())}</div>
          <div>
            <div class="rail-name">${esc(personLabel(state.profile))}</div>
            <div class="rail-dept">${esc(state.profile.department || categoryLabel(state.profile.role))}</div>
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
        <li class="rail-area rail-finish ${ai === FINISH ? 'current' : ''} ${hasComments ? 'done' : ''}">
          <button data-finish>
            <span class="rail-icon">${icon('message', 15)}</span>
            <span class="rail-label">Final comments</span>
            <span class="rail-count">Optional</span>
          </button>
        </li>
      </ol>

      <a href="#/report" class="btn btn-outline btn-block">${icon('chart', 16)} ${total >= TOTAL_QUESTIONS ? 'View your report' : 'Preview report so far'}</a>
    </aside>`;
}

function questionStage(ai, qi) {
  const area = AREAS[ai];
  const q = area.questions[qi];
  const current = state.answers[q.id];
  return `
      <div class="stage-inner fade-in" id="stage">
        <div class="stage-meta">
          <span class="stage-area">${areaIcon(area.id, 16)} Area ${ai + 1} of ${AREAS.length} · ${area.name}</span>
          <div class="segments" aria-hidden="true">${area.questions.map((x, j) => `<span class="${state.answers[x.id] !== undefined ? 'filled' : ''} ${j === qi ? 'here' : ''}"></span>`).join('')}</div>
        </div>

        <div class="q-count">Question ${qi + 1} of ${area.questions.length}</div>
        <h1 class="q-text" id="q-text">${q.text}</h1>
        <p class="q-hint">Choose the statement that best describes how your division works <strong>today</strong>.</p>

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
          <button class="btn ${current !== undefined ? 'btn-primary' : 'btn-outline'}" id="btn-next">${current !== undefined ? 'Next' : 'Skip for now'} ${icon('arrowRight', 16)}</button>
        </div>
      </div>`;
}

function finishStage() {
  const missing = TOTAL_QUESTIONS - answeredCount();
  const value = state.comments || '';
  return `
      <div class="stage-inner fade-in" id="stage">
        <div class="stage-meta">
          <span class="stage-area">${icon('message', 16)} Final step · Optional</span>
        </div>

        <div class="q-count">Almost done</div>
        <h1 class="q-text">Anything else you'd like to add?</h1>
        <p class="q-hint">Add context behind your answers, challenges your team faces, or ideas for improvement. This is optional, so leave it blank if you have nothing to add.</p>

        ${missing > 0 ? `
        <div class="notice notice-stage">
          ${icon('help', 18)}
          <span>You've left <strong>${missing}</strong> question${missing === 1 ? '' : 's'} unanswered. You can still see your report, but unanswered questions don't count towards your score.</span>
          <button class="btn btn-sm btn-outline" data-area="${firstUnanswered().area}">Answer them ${icon('arrowRight', 14)}</button>
        </div>` : ''}

        <label class="sr-only" for="comments">Additional comments</label>
        <textarea id="comments" class="comments-box" rows="8" maxlength="${COMMENTS_MAX}" placeholder="For example: we still reconcile most transactions manually because…">${esc(value)}</textarea>
        <div class="comments-meta">
          <span class="muted small" id="comments-saved">Saved automatically</span>
          <span class="muted small" id="comments-count">${value.length} / ${COMMENTS_MAX}</span>
        </div>

        <div class="stage-nav">
          <button class="btn btn-text" id="btn-prev">${icon('arrowLeft', 16)} Previous</button>
          <a class="btn btn-primary" href="#/report">Submit assessment ${icon('arrowRight', 16)}</a>
        </div>
      </div>`;
}

function moveTo(area, q) {
  state.cursor = { area, q };
  renderAssess($('#view'));
  updateAppbar('assess');
  if (window.innerWidth < 900) $('#stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function step(dir) {
  let { area, q } = state.cursor;
  if (area === FINISH) {
    if (dir < 0) moveTo(FINISH - 1, AREAS[FINISH - 1].questions.length - 1);
    else go('/report');
    return;
  }
  q += dir;
  if (q < 0) { area -= 1; if (area < 0) return; q = AREAS[area].questions.length - 1; }
  if (q >= AREAS[area].questions.length) {
    area += 1; q = 0;
    if (area >= AREAS.length) return moveTo(FINISH, 0);
  }
  moveTo(area, q);
}

function answer(raw) {
  const { area, q } = state.cursor;
  const qid = AREAS[area].questions[q].id;
  state.answers[qid] = raw === 'unsure' ? 'unsure' : parseInt(raw, 10);
  store.set('jaiz_answers', state.answers);

  // Show the selection, then auto-advance (after the last question this opens the comments step)
  $$('.rung, .unsure').forEach(b => {
    const on = b.dataset.val === String(raw);
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
  });
  clearTimeout(answer._t);
  answer._t = setTimeout(() => {
    if (parseRoute().name === 'assess') step(1);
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
          <div class="report-who">${[personLabel(p), categoryLabel(p.role), p.department, p.division].filter(Boolean).map(esc).join(' <span>·</span> ')}</div>
        </div>
        <div class="report-actions">
          <div class="menu">
            <button class="btn btn-ghost-light" id="btn-export" aria-haspopup="true">${icon('download', 16)} Export</button>
            <div class="menu-pop right hidden" id="export-pop" role="menu">
              <button role="menuitem" data-export="pdf">${icon('file', 16)} PDF report <small>Scores, chart, answers, comments, AI report</small></button>
              <button role="menuitem" data-export="png">${icon('image', 16)} Radar chart (PNG) <small>For slides</small></button>
              <button role="menuitem" data-export="csv">${icon('table', 16)} Spreadsheet (CSV) <small>Scores and answers</small></button>
              <button role="menuitem" data-export="copy">${icon('copy', 16)} Copy summary <small>For email or chat</small></button>
            </div>
          </div>
          <button class="btn btn-accent" id="btn-submit">${icon('upload', 16)} ${submittedEntry() ? 'Update submission' : 'Submit assessment'}</button>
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
      ${company.company ? `<div class="bars-legend"><span><i class="lg-bar"></i> Your division</span><span><i class="lg-dot"></i> Company average</span></div>` : ''}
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
  const comments = (state.comments || '').trim();
  return `
  <div class="answers">
    <section class="card answers-area">
      <div class="card-head"><h3>${icon('message', 18)} Your comments</h3></div>
      ${comments ? `<p class="comments-text">${esc(comments)}</p>` : `<p class="muted small">No additional comments. This is optional.</p>`}
    </section>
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

function submittedEntry() {
  const id = store.get('jaiz_submitted_id', null);
  return id ? store.get('jaiz_all_assessments', []).find(a => a.id === id) || null : null;
}

async function submitAssessment() {
  if (answeredCount() === 0) return toast('Answer some questions first');
  const all = store.get('jaiz_all_assessments', []);
  const areaScores = calculateAreaScores(state.answers);
  const overall = calculateOverallScore(areaScores);
  const maturity = getMaturityLabel(overall);
  const entry = {
    id: store.get('jaiz_submitted_id', null) || Date.now(),
    timestamp: new Date().toISOString(),
    profile: { ...state.profile },
    answers: { ...state.answers },
    comments: (state.comments || '').trim()
  };
  const idx = all.findIndex(a => a.id === entry.id);
  if (idx >= 0) all[idx] = entry; else all.push(entry);
  store.set('jaiz_all_assessments', all);
  store.set('jaiz_submitted_id', entry.id);

  try {
    const res = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: state.profile.role,
        department: state.profile.department,
        division: state.profile.division,
        answers: state.answers,
        scores: areaScores.map(a => ({ id: a.id, name: a.name, score: a.score })),
        overall,
        maturity: maturity.label,
        comments: (state.comments || '').trim()
      })
    });
    if (res.ok) store.set('jaiz_synced_' + entry.id, true);
  } catch (e) {
    // server save failed — local save still worked
  }

  toast(idx >= 0 ? 'Submission updated' : 'Assessment submitted');
  const btn = $('#btn-submit');
  if (btn) btn.innerHTML = `${icon('upload', 16)} Update submission`;
  if (['company', 'division'].includes(parseRoute().name)) render();
}

/* ─────────────────────────────────────────────
   AI adviser
   ───────────────────────────────────────────── */
const SUGGESTIONS = [
  'What should we do first?',
  'Which AI use cases fit my division?',
  'How do we move from Defined to Managed?',
  'What are the risks of our weakest area?'
];

function adviserPanel() {
  return `
  <div class="adviser">
    <div class="card adviser-main">
      <div class="card-head">
        <div>
          <h3>${icon('sparkles', 18)} Advisory report</h3>
          <p class="muted small">Three priorities, a 90-day plan, AI use cases for ${esc(state.profile.department || 'your division')}, and quick wins.</p>
        </div>
        <div class="adviser-btns">
          <button class="btn btn-primary" id="btn-generate">${icon(state.aiReport ? 'refresh' : 'sparkles', 16)} ${state.aiReport ? 'Regenerate' : 'Generate report'}</button>
          <button class="btn btn-outline danger hidden" id="btn-stop">${icon('stop', 14)} Stop</button>
        </div>
      </div>

      <div class="ai-report" id="ai-report">
        ${state.aiReport ? marked.parse(state.aiReport) : `
        <div class="ai-empty">
          <div class="ai-empty-grid">
            <div><span>01</span>Three priority recommendations</div>
            <div><span>02</span>A month-by-month 90-day plan</div>
            <div><span>03</span>AI use cases for your division</div>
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
        <input type="text" id="chat-input" placeholder="Ask a follow-up question…">
        <button class="icon-btn filled" type="submit" aria-label="Send">${icon('send', 16)}</button>
      </form>
    </aside>
  </div>`;
}

function bindAdviser() {
  const rerender = () => { $('#panel-adviser').innerHTML = adviserPanel(); bindAdviser(); };

  const genBtn = $('#btn-generate'), stopBtn = $('#btn-stop'), out = $('#ai-report');
  genBtn?.addEventListener('click', async () => {
    const { areaScores, overall, maturity } = results();
    genBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    out.innerHTML = '<div class="loading-pulse">Drafting your advisory report…</div>';
    try {
      const report = await generateReport(state.profile, areaScores, overall, maturity.label,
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
    if (!question) return;
    $('.chat-suggest', log)?.remove();
    const { areaScores, overall, maturity } = results();
    log.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(question)}</div>`);
    const reply = document.createElement('div');
    reply.className = 'msg assistant';
    reply.innerHTML = '<span class="loading-dots">Thinking</span>';
    log.appendChild(reply);
    log.scrollTop = log.scrollHeight;
    try {
      await askFollowUp(question, state.profile, areaScores, overall, maturity.label,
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
        <p class="lede-dark">Combined results from every assessment submitted in this browser, grouped by division.</p>
      </div>
      <div class="page-head-actions">
        ${answeredCount() ? `<button class="btn btn-primary" id="btn-submit-company">${icon('upload', 16)} ${submittedEntry() ? 'Update my submission' : 'Submit my assessment'}</button>` : ''}
        ${data.all.length ? `<button class="btn btn-text danger" id="btn-clear-company">${icon('trash', 15)} Clear company data</button>` : ''}
      </div>
    </div>
  </section>`;

  if (!data.all.length) {
    view.innerHTML = head + `
    <section class="wrap narrow empty">
      <div class="empty-icon">${icon('building', 28)}</div>
      <h2 class="h2">No assessments submitted yet</h2>
      <p class="lede-dark">When colleagues submit their assessments, division scores and a bank-wide heatmap will appear here.</p>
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
        <div class="muted small">across ${departments.length} division${departments.length === 1 ? '' : 's'}</div>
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

    ${heatCard('Heatmap by division', 'Division', 'Company average', company, depts, d => '#/division/' + encodeURIComponent(d.name))}

    <div class="card">
      <div class="card-head"><h3>Division ranking</h3><span class="muted small">Overall score</span></div>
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

    ${commentsCard(data.all)}
  </div>`;
  bindCompany();
}

function commentsCard(all) {
  const withComments = all.filter(a => (a.comments || '').trim()).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return `
    <div class="card">
      <div class="card-head">
        <h3>${icon('message', 18)} Comments from respondents</h3>
        <span class="muted small">${withComments.length} of ${all.length} added comments</span>
      </div>
      ${withComments.length ? `<ul class="comment-list">${withComments.map(a => `
        <li>
          <div class="comment-who"><strong>${esc(personLabel(a.profile))}</strong> · ${esc(categoryLabel(a.profile.role))}${a.profile.department ? ` · ${esc(a.profile.department)}` : ''}${a.profile.division ? ` / ${esc(a.profile.division)}` : ''}
            <span class="muted small">${new Date(a.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          <p class="comments-text">${esc(a.comments)}</p>
        </li>`).join('')}</ul>` : `<p class="muted small">No one has added comments yet.</p>`}
    </div>`;
}

function renderRestricted(view, kind) {
  const copy = kind === 'division'
    ? ['Division view is for EDs and Heads of Division', 'Combined results for a division are available to its ED and Head of Division, and to the MD. Your own report is available to you at any time.']
    : ['Company view is for the Managing Director', 'Combined results across divisions are only available to the MD. Your own report is available to you at any time.'];
  view.innerHTML = `
  <section class="wrap narrow empty">
    <div class="empty-icon">${icon('lock', 28)}</div>
    <h1 class="h1">${copy[0]}</h1>
    <p class="lede-dark">${copy[1]}</p>
    <div class="hero-actions center">
      <a href="#/report" class="btn btn-primary">View your report ${icon('arrowRight', 16)}</a>
      <a href="#/" class="btn btn-outline">Back to home</a>
    </div>
  </section>`;
}

/* ─────────────────────────────────────────────
   Department view (ED and Head of Division: own department; MD: any)
   ───────────────────────────────────────────── */
function renderDepartment(view, requested) {
  // EDs and HODs are locked to their own department; the MD can open any department.
  const dept = isMD() && requested && DIVISIONS_BY_DEPT[requested] ? requested : state.profile.department;
  const all = store.get('jaiz_all_assessments', []);
  const mine = all.filter(a => a.profile.department === dept);
  const mySub = submittedEntry();

  const head = `
  <section class="page-head">
    <div class="wrap page-head-inner">
      <div>
        ${isMD() ? `<a href="#/company" class="back-link">${icon('arrowLeft', 16)} Company view</a>` : ''}
        <div class="eyebrow">Division view</div>
        <h1 class="h1">${esc(dept)}</h1>
        <p class="lede-dark">Combined results from assessments submitted by staff in this division.</p>
      </div>
      <div class="page-head-actions">
        ${answeredCount() && state.profile.department === dept
          ? `<button class="btn btn-primary" id="btn-submit-dept">${icon('upload', 16)} ${mySub ? 'Update my submission' : 'Submit my assessment'}</button>` : ''}
      </div>
    </div>
  </section>`;

  if (!mine.length) {
    view.innerHTML = head + `
    <section class="wrap narrow empty">
      <div class="empty-icon">${icon('users', 28)}</div>
      <h2 class="h2">No assessments submitted yet</h2>
      <p class="lede-dark">When staff in ${esc(dept)} submit their assessments, the division score, a breakdown by group and their comments will appear here.</p>
    </section>`;
    $('#btn-submit-dept')?.addEventListener('click', submitAssessment);
    return;
  }

  // Treat each division as a group, so the aggregate's "company" row is the department average.
  const byDivision = aggregateAssessments(mine.map(a => ({ ...a, profile: { ...a.profile, department: a.profile.division || 'No group' } })));
  const deptAvg = byDivision.company;
  const divisions = [...byDivision.departments].sort((a, b) => b.overall - a.overall);
  const areaScores = deptAvg.areaScores.map(a => ({ ...a, maturity: getMaturityLabel(a.score) }));
  const scored = areaScores.filter(a => a.score > 0);
  const best = [...scored].sort((a, b) => b.score - a.score)[0];
  const worst = [...scored].sort((a, b) => a.score - b.score)[0];
  const people = mine.map(a => {
    const overall = calculateOverallScore(calculateAreaScores(a.answers));
    return { ...a, overall, maturity: getMaturityLabel(overall) };
  }).sort((a, b) => b.overall - a.overall);

  view.innerHTML = head + `
  <div class="wrap company">
    <div class="kpis">
      <div class="kpi kpi-hero">
        <div class="kpi-label">Division score</div>
        <div class="kpi-value">${fmt(deptAvg.overall)}<small>/5</small></div>
        ${levelDot(deptAvg.maturity)}
      </div>
      <div class="kpi">
        <div class="kpi-label">Respondents</div>
        <div class="kpi-value">${mine.length}</div>
        <div class="muted small">across ${divisions.length} group${divisions.length === 1 ? '' : 's'}</div>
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
        <h3>Scores by area</h3>
        <span class="muted small">Division average, ranked</span>
      </div>
      ${areaBarsSorted(areaScores)}
    </div>

    ${heatCard('Heatmap by group', 'Group', 'Division average', deptAvg, divisions)}

    <div class="card">
      <div class="card-head"><h3>Respondents</h3><span class="muted small">Overall score per person</span></div>
      <ul class="rank">
        ${people.map((a, i) => `
        <li>
          <span class="rank-pos">${i + 1}</span>
          <span class="rank-name">${esc(personLabel(a.profile))}<small>${esc(categoryLabel(a.profile.role))} · ${esc(a.profile.division || 'No group')}</small></span>
          <span class="bar-track"><span class="bar-fill" style="width:${(a.overall / 5) * 100}%;background:${a.maturity.color}"></span>
            <i class="bar-dot" style="left:${(deptAvg.overall / 5) * 100}%" title="Division average"></i></span>
          <span class="rank-score">${fmt(a.overall)}</span>
          ${levelDot(a.maturity)}
        </li>`).join('')}
      </ul>
      <div class="bars-legend"><span><i class="lg-dot"></i> Division average (${fmt(deptAvg.overall)})</span></div>
    </div>

    ${commentsCard(mine)}
  </div>`;
  $('#btn-submit-dept')?.addEventListener('click', submitAssessment);
}

function areaBarsSorted(areaScores) {
  const keep = state.sortByScore;
  state.sortByScore = true;
  const html = areaBars(areaScores, {});
  state.sortByScore = keep;
  return html;
}

// Heatmap card shared by the company view (rows = departments) and department view (rows = divisions).
function heatCard(title, firstCol, avgLabel, avg, rows, linkFor = null) {
  return `
    <div class="card">
      <div class="card-head">
        <div>
          <h3>${title}</h3>
          <p class="muted small">Average score per area. Darker means more mature.${linkFor ? ' Select a division to open it.' : ''}</p>
        </div>
        <div class="heat-legend">
          <span>1</span>${[1, 2, 3, 4, 5].map(n => `<i style="background:${heatColor(n).bg}"></i>`).join('')}<span>5</span>
        </div>
      </div>
      <div class="heat-scroll">
        <table class="heat">
          <thead>
            <tr>
              <th class="heat-dept">${firstCol}</th>
              <th class="heat-n">n</th>
              ${AREAS.map(a => `<th title="${a.name}"><span class="heat-col">${areaIcon(a.id, 15)}<span>${SHORT_NAMES[a.id]}</span></span></th>`).join('')}
              <th class="heat-overall">Overall</th>
            </tr>
          </thead>
          <tbody>
            <tr class="heat-company">
              <td class="heat-dept">${avgLabel}</td>
              <td class="heat-n">${avg.totalRespondents}</td>
              ${avg.areaScores.map(a => heatCell(a.score)).join('')}
              ${heatCell(avg.overall, true)}
            </tr>
            ${rows.map(d => `
            <tr>
              <td class="heat-dept">${linkFor ? `<a href="${linkFor(d)}" class="heat-link">${esc(d.name)}</a>` : esc(d.name)}</td>
              <td class="heat-n">${d.respondents}</td>
              ${d.areaScores.map(a => heatCell(a.score)).join('')}
              ${heatCell(d.overall, true)}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function heatCell(score, strong = false) {
  const c = heatColor(score);
  return `<td class="heat-cell ${strong ? 'strong' : ''}" style="background:${c.bg};color:${c.fg}">${fmt(score)}</td>`;
}

const DEMO_COMMENTS = [
  'Most of our reporting is still assembled manually in spreadsheets each month. A shared data platform would save the team days.',
  'Staff are keen to use AI tools but we have no approved tools or guidance yet.',
  'Branch systems are stable, but integration with the core banking system is slow to change.'
];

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
          profile: { title: `Demo respondent ${r + 1}`, role: 'Other', department: dept, division: DIVISIONS_BY_DEPT[dept][r % DIVISIONS_BY_DEPT[dept].length] }, answers,
          comments: r === 0 && di % 3 === 0 ? DEMO_COMMENTS[(di / 3) % DEMO_COMMENTS.length] : '' });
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
  state.profile = { title: 'Head, IT Applications', role: 'HOD', department: 'Technology', division: 'IT Application Management' };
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
async function syncPendingSubmissions() {
  const all = store.get('jaiz_all_assessments', []);
  if (!all.length) return;
  for (const entry of all) {
    const syncKey = 'jaiz_synced_' + entry.id;
    if (store.get(syncKey, false)) continue;
    const areaScores = calculateAreaScores(entry.answers || {});
    const overall = calculateOverallScore(areaScores);
    const maturity = getMaturityLabel(overall);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: entry.profile?.role,
          department: entry.profile?.department,
          division: entry.profile?.division,
          answers: entry.answers,
          scores: areaScores.map(a => ({ id: a.id, name: a.name, score: a.score })),
          overall,
          maturity: maturity.label,
          comments: (entry.comments || '').trim()
        })
      });
      if (res.ok) store.set(syncKey, true);
    } catch { /* server unreachable — will retry next visit */ }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  setupChrome();
  window.addEventListener('hashchange', render);
  render();
  syncPendingSubmissions();
});
