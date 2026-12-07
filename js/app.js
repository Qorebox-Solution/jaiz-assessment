import { AREAS } from './questions.js';
import { calculateAreaScores, calculateOverallScore, getTopAreas, getBottomAreas, generateStandoutText, getMaturityLabel, aggregateAssessments } from './scoring.js';
import { createRadarChart, createComparisonRadarChart } from './charts.js';
import { generateReport, askFollowUp, stopGeneration, clearConversation } from './ai-adviser.js';
import { downloadPDF, downloadPNG, downloadCSV, copySummary, saveAnswers, loadAnswers, clearEverything } from './export.js';

const DEPARTMENTS = [
  'Corporate Banking',
  'Retail Banking',
  'Digital Banking & Innovation',
  'Information Technology',
  'Risk Management',
  'Internal Audit',
  'Human Resources',
  'Finance & Strategy',
  'Legal & Compliance',
  'Operations',
  'Marketing & Communications',
  'Treasury'
];

const DIVISIONS_BY_DEPT = {
  'Corporate Banking': ['Corporate Finance', 'Trade Finance', 'Relationship Management', 'SME Banking'],
  'Retail Banking': ['Branch Operations', 'Consumer Lending', 'Deposits', 'Cards & Payments'],
  'Digital Banking & Innovation': ['Digital Channels', 'Product Development', 'Innovation Lab', 'Partnerships'],
  'Information Technology': ['Infrastructure', 'Application Development', 'IT Security', 'Data & Analytics'],
  'Risk Management': ['Credit Risk', 'Operational Risk', 'Market Risk', 'Enterprise Risk'],
  'Internal Audit': ['IT Audit', 'Financial Audit', 'Operational Audit', 'Compliance Audit'],
  'Human Resources': ['Talent Acquisition', 'Learning & Development', 'HR Operations', 'Employee Relations'],
  'Finance & Strategy': ['Financial Reporting', 'Budgeting & Planning', 'Strategy', 'Investor Relations'],
  'Legal & Compliance': ['Legal Advisory', 'Regulatory Compliance', 'Shariah Compliance', 'AML/CFT'],
  'Operations': ['Payment Operations', 'Account Services', 'Reconciliation', 'Facility Management'],
  'Marketing & Communications': ['Brand Management', 'Digital Marketing', 'Corporate Communications', 'Customer Insights'],
  'Treasury': ['Asset & Liability Management', 'Investment', 'Liquidity Management', 'FX Operations']
};

let state = {
  currentScreen: 'welcome',
  currentArea: 0,
  answers: {},
  profile: {},
  aiReport: null,
  apiKey: ''
};

function init() {
  state.answers = JSON.parse(localStorage.getItem('jaiz_answers') || '{}');
  state.profile = JSON.parse(localStorage.getItem('jaiz_profile') || '{}');
  state.aiReport = localStorage.getItem('jaiz_ai_report') || null;
  state.apiKey = localStorage.getItem('jaiz_api_key') || '';

  setupNavigation();
  setupProfileForm();
  setupAssessment();
  setupAIAdviser();
  setupExport();
  setupAggregation();

  if (state.profile.name) {
    showScreen('assessment');
  } else {
    showScreen('welcome');
  }
}

function showScreen(screen) {
  state.currentScreen = screen;
  document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(`screen-${screen}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.toggle('active', el.dataset.screen === screen);
  });

  if (screen === 'results') {
    updateResults();
  } else if (screen === 'aggregation') {
    updateAggregation();
  }
}

function setupNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showScreen(link.dataset.screen);
    });
  });

  document.getElementById('btn-start')?.addEventListener('click', () => {
    if (state.profile.name) {
      showScreen('assessment');
    } else {
      showScreen('profile');
    }
  });

  document.getElementById('btn-load-sample')?.addEventListener('click', loadSampleData);
}

function setupProfileForm() {
  const deptSelect = document.getElementById('profile-department');
  const divSelect = document.getElementById('profile-division');

  if (deptSelect) {
    DEPARTMENTS.forEach(dept => {
      const opt = document.createElement('option');
      opt.value = dept;
      opt.textContent = dept;
      deptSelect.appendChild(opt);
    });

    deptSelect.addEventListener('change', () => {
      divSelect.innerHTML = '<option value="">Select division...</option>';
      const divs = DIVISIONS_BY_DEPT[deptSelect.value] || [];
      divs.forEach(div => {
        const opt = document.createElement('option');
        opt.value = div;
        opt.textContent = div;
        divSelect.appendChild(opt);
      });
    });
  }

  if (state.profile.name) {
    document.getElementById('profile-name').value = state.profile.name || '';
    document.getElementById('profile-role').value = state.profile.role || '';
    if (deptSelect) {
      deptSelect.value = state.profile.department || '';
      deptSelect.dispatchEvent(new Event('change'));
      setTimeout(() => {
        divSelect.value = state.profile.division || '';
      }, 0);
    }
  }

  document.getElementById('profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.profile = {
      name: document.getElementById('profile-name').value,
      role: document.getElementById('profile-role').value,
      department: document.getElementById('profile-department').value,
      division: document.getElementById('profile-division').value
    };
    localStorage.setItem('jaiz_profile', JSON.stringify(state.profile));
    showScreen('assessment');
  });
}

function setupAssessment() {
  const tabsContainer = document.getElementById('area-tabs');
  const questionsContainer = document.getElementById('questions-container');

  if (!tabsContainer || !questionsContainer) return;

  const sidebarTitle = document.createElement('div');
  sidebarTitle.className = 'area-sidebar-title';
  sidebarTitle.textContent = 'Assessment Areas';
  tabsContainer.appendChild(sidebarTitle);

  AREAS.forEach((area, areaIdx) => {
    const tab = document.createElement('button');
    tab.className = 'area-tab';
    tab.dataset.area = areaIdx;
    tab.innerHTML = `<span class="area-icon">${area.icon}</span><span class="area-name">${area.name}</span><span class="area-progress">0/5</span>`;
    tab.addEventListener('click', () => selectArea(areaIdx));
    tabsContainer.appendChild(tab);
  });

  selectArea(0);
}

function selectArea(idx) {
  state.currentArea = idx;
  const area = AREAS[idx];

  document.querySelectorAll('.area-tab').forEach((tab, i) => {
    tab.classList.toggle('active', i === idx);
  });

  const container = document.getElementById('questions-container');
  container.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'area-header';
  header.innerHTML = `<h2>${area.icon} ${area.name}</h2>`;
  container.appendChild(header);

  const totalAreas = AREAS.length;

  area.questions.forEach((q, qIdx) => {
    const card = document.createElement('div');
    card.className = 'question-card';
    card.innerHTML = `
      <div class="question-number">Question ${qIdx + 1} of 5</div>
      <h3 class="question-text">${q.text}</h3>
      <div class="options-grid">
        ${q.options.map(opt => `
          <label class="option-card ${state.answers[q.id] === opt.level ? 'selected' : ''}">
            <input type="radio" name="${q.id}" value="${opt.level}" ${state.answers[q.id] === opt.level ? 'checked' : ''}>
            <div class="option-level">Level ${opt.level}</div>
            <div class="option-text">${opt.text}</div>
          </label>
        `).join('')}
        <label class="option-card option-unsure ${state.answers[q.id] === 'unsure' ? 'selected' : ''}">
          <input type="radio" name="${q.id}" value="unsure" ${state.answers[q.id] === 'unsure' ? 'checked' : ''}>
          <div class="option-level">Not Sure</div>
          <div class="option-text">I'm not sure about this one — skip it from scoring.</div>
        </label>
      </div>
    `;

    card.querySelectorAll('input[type="radio"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const val = radio.value === 'unsure' ? 'unsure' : parseInt(radio.value);
        state.answers[q.id] = val;
        localStorage.setItem('jaiz_answers', JSON.stringify(state.answers));
        card.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
        radio.closest('.option-card').classList.add('selected');
        updateProgress();
      });
    });

    container.appendChild(card);
  });

  const navRow = document.createElement('div');
  navRow.className = 'area-nav-buttons';
  navRow.innerHTML = `
    ${idx > 0 ? `<button class="btn-area-nav btn-area-prev" id="btn-prev-area">← ${AREAS[idx - 1].icon} ${AREAS[idx - 1].name}</button>` : '<div></div>'}
    ${idx < totalAreas - 1 ? `<button class="btn-area-nav btn-area-next" id="btn-next-area">${AREAS[idx + 1].icon} ${AREAS[idx + 1].name} →</button>` : `<button class="btn-area-nav btn-area-next btn-view-results" onclick="document.querySelectorAll('.nav-link')[2].click()">View Results →</button>`}
  `;
  container.appendChild(navRow);

  document.getElementById('btn-prev-area')?.addEventListener('click', () => {
    selectArea(idx - 1);
    document.getElementById('questions-container').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('btn-next-area')?.addEventListener('click', () => {
    selectArea(idx + 1);
    document.getElementById('questions-container').scrollIntoView({ behavior: 'smooth' });
  });

  updateProgress();
}

function updateProgress() {
  const totalAnswered = Object.keys(state.answers).length;
  const progressEl = document.getElementById('progress-text');
  const progressBar = document.getElementById('progress-bar');

  if (progressEl) progressEl.textContent = `${totalAnswered} of 60 answered`;
  if (progressBar) progressBar.style.width = `${(totalAnswered / 60) * 100}%`;

  AREAS.forEach((area, idx) => {
    const answered = area.questions.filter(q => state.answers[q.id] !== undefined).length;
    const tab = document.querySelectorAll('.area-tab')[idx];
    if (tab) {
      tab.querySelector('.area-progress').textContent = `${answered}/5`;
      if (answered === 5) tab.classList.add('complete');
      else tab.classList.remove('complete');
    }
  });
}

function updateResults() {
  const areaScores = calculateAreaScores(state.answers);
  const overall = calculateOverallScore(areaScores);
  const maturity = getMaturityLabel(overall);

  document.getElementById('overall-score').textContent = overall;
  document.getElementById('overall-label').textContent = maturity.label;
  document.getElementById('overall-description').textContent = maturity.description;
  document.getElementById('overall-score-display').style.borderColor = maturity.color;

  createRadarChart('radar-chart', areaScores);

  const topAreas = getTopAreas(areaScores);
  const bottomAreas = getBottomAreas(areaScores);

  const strengthsEl = document.getElementById('strengths-list');
  strengthsEl.innerHTML = topAreas.map(a => `
    <div class="insight-item strength">
      <span class="insight-icon">${AREAS.find(ar => ar.id === a.id)?.icon || '✓'}</span>
      <div>
        <strong>${a.name}</strong>
        <span class="score-badge" style="background:${a.maturity.color}">${a.score}/5</span>
      </div>
    </div>
  `).join('');

  const focusEl = document.getElementById('focus-list');
  focusEl.innerHTML = bottomAreas.map(a => `
    <div class="insight-item focus">
      <span class="insight-icon">${AREAS.find(ar => ar.id === a.id)?.icon || '→'}</span>
      <div>
        <strong>${a.name}</strong>
        <span class="score-badge" style="background:${a.maturity.color}">${a.score}/5</span>
      </div>
    </div>
  `).join('');

  document.getElementById('standout-text').textContent = generateStandoutText(areaScores, overall);

  const scoresListEl = document.getElementById('scores-by-area');
  scoresListEl.innerHTML = areaScores.map(a => `
    <div class="area-score-row">
      <div class="area-score-name">${a.icon} ${a.name}</div>
      <div class="area-score-bar-container">
        <div class="area-score-bar" style="width:${(a.score / 5) * 100}%;background:${a.maturity.color}"></div>
      </div>
      <div class="area-score-value">${a.score}/5</div>
      <div class="area-score-label" style="color:${a.maturity.color}">${a.maturity.label}</div>
    </div>
  `).join('');
}

function setupAIAdviser() {
  const apiKeyInput = document.getElementById('gemini-api-key');
  const generateBtn = document.getElementById('btn-generate-report');
  const stopBtn = document.getElementById('btn-stop-generation');
  const reportContainer = document.getElementById('ai-report-content');
  const chatInput = document.getElementById('ai-chat-input');
  const chatSendBtn = document.getElementById('btn-chat-send');
  const chatClearBtn = document.getElementById('btn-chat-clear');
  const chatMessages = document.getElementById('chat-messages');

  if (apiKeyInput && state.apiKey) {
    apiKeyInput.value = state.apiKey;
  }

  if (state.aiReport && reportContainer) {
    reportContainer.innerHTML = marked.parse(state.aiReport);
    document.getElementById('ai-report-section').classList.remove('hidden');
    document.getElementById('ai-chat-section').classList.remove('hidden');
  }

  apiKeyInput?.addEventListener('change', () => {
    state.apiKey = apiKeyInput.value.trim();
    localStorage.setItem('jaiz_api_key', state.apiKey);
  });

  generateBtn?.addEventListener('click', async () => {
    if (!state.apiKey) {
      apiKeyInput.focus();
      apiKeyInput.classList.add('shake');
      setTimeout(() => apiKeyInput.classList.remove('shake'), 500);
      return;
    }

    const areaScores = calculateAreaScores(state.answers);
    const overall = calculateOverallScore(areaScores);
    const maturity = getMaturityLabel(overall);

    generateBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    reportContainer.innerHTML = '<div class="loading-pulse">Generating your AI advisory report...</div>';
    document.getElementById('ai-report-section').classList.remove('hidden');

    try {
      const report = await generateReport(
        state.apiKey,
        state.profile,
        areaScores,
        overall,
        maturity.label,
        (chunk, full) => {
          reportContainer.innerHTML = marked.parse(full);
        }
      );

      state.aiReport = report;
      localStorage.setItem('jaiz_ai_report', report);
      document.getElementById('ai-chat-section').classList.remove('hidden');
    } catch (err) {
      reportContainer.innerHTML = `<div class="error-message">Error: ${err.message}</div>`;
    }

    generateBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  });

  stopBtn?.addEventListener('click', () => {
    stopGeneration();
    generateBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  });

  chatSendBtn?.addEventListener('click', sendChatMessage);
  chatInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });

  chatClearBtn?.addEventListener('click', () => {
    clearConversation();
    chatMessages.innerHTML = '';
  });

  async function sendChatMessage() {
    const question = chatInput.value.trim();
    if (!question || !state.apiKey) return;

    chatInput.value = '';
    const areaScores = calculateAreaScores(state.answers);
    const overall = calculateOverallScore(areaScores);
    const maturity = getMaturityLabel(overall);

    chatMessages.innerHTML += `<div class="chat-msg user"><strong>You:</strong> ${escapeHtml(question)}</div>`;
    const responseDiv = document.createElement('div');
    responseDiv.className = 'chat-msg assistant';
    responseDiv.innerHTML = '<strong>AI Adviser:</strong> <span class="loading-dots">Thinking...</span>';
    chatMessages.appendChild(responseDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
      await askFollowUp(
        state.apiKey,
        question,
        state.profile,
        areaScores,
        overall,
        maturity.label,
        (chunk, full) => {
          responseDiv.innerHTML = `<strong>AI Adviser:</strong> ${marked.parse(full)}`;
          chatMessages.scrollTop = chatMessages.scrollHeight;
        }
      );
    } catch (err) {
      responseDiv.innerHTML = `<strong>AI Adviser:</strong> <span class="error-message">Error: ${err.message}</span>`;
    }
  }
}

function setupExport() {
  document.getElementById('btn-export-pdf')?.addEventListener('click', () => {
    const areaScores = calculateAreaScores(state.answers);
    const overall = calculateOverallScore(areaScores);
    const maturity = getMaturityLabel(overall);
    downloadPDF(state.profile, areaScores, overall, maturity.label, state.aiReport);
  });

  document.getElementById('btn-export-png')?.addEventListener('click', downloadPNG);

  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    const areaScores = calculateAreaScores(state.answers);
    downloadCSV(state.profile, areaScores);
  });

  document.getElementById('btn-copy-summary')?.addEventListener('click', () => {
    const areaScores = calculateAreaScores(state.answers);
    const overall = calculateOverallScore(areaScores);
    const maturity = getMaturityLabel(overall);
    copySummary(state.profile, areaScores, overall, maturity.label);
    const btn = document.getElementById('btn-copy-summary');
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = orig, 2000);
  });

  document.getElementById('btn-save-answers')?.addEventListener('click', saveAnswers);

  document.getElementById('btn-load-answers')?.addEventListener('click', () => {
    document.getElementById('load-file-input').click();
  });

  document.getElementById('load-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = await loadAnswers(file);
      state.profile = data.profile || {};
      state.answers = data.answers || {};
      state.aiReport = data.aiReport || null;
      showScreen('results');
    } catch (err) {
      alert('Could not load file: ' + err.message);
    }
    e.target.value = '';
  });

  document.getElementById('btn-clear-all')?.addEventListener('click', () => {
    if (confirm('This will clear all your answers, profile, and AI report. Are you sure?')) {
      clearEverything();
      state = { currentScreen: 'welcome', currentArea: 0, answers: {}, profile: {}, aiReport: null, apiKey: '' };
      showScreen('welcome');
    }
  });
}

function setupAggregation() {
  document.getElementById('btn-submit-assessment')?.addEventListener('click', () => {
    if (Object.keys(state.answers).length === 0) {
      alert('Please complete at least some questions before submitting.');
      return;
    }

    const assessments = JSON.parse(localStorage.getItem('jaiz_all_assessments') || '[]');
    assessments.push({
      id: Date.now(),
      timestamp: new Date().toISOString(),
      profile: { ...state.profile },
      answers: { ...state.answers }
    });
    localStorage.setItem('jaiz_all_assessments', JSON.stringify(assessments));
    alert(`Assessment submitted for ${state.profile.name} (${state.profile.department}). ${assessments.length} total assessments recorded.`);
    updateAggregation();
  });
}

function updateAggregation() {
  const assessments = JSON.parse(localStorage.getItem('jaiz_all_assessments') || '[]');
  const countEl = document.getElementById('total-assessments');
  if (countEl) countEl.textContent = assessments.length;

  if (assessments.length === 0) {
    document.getElementById('aggregation-empty').classList.remove('hidden');
    document.getElementById('aggregation-results').classList.add('hidden');
    return;
  }

  document.getElementById('aggregation-empty').classList.add('hidden');
  document.getElementById('aggregation-results').classList.remove('hidden');

  const results = aggregateAssessments(assessments);

  // Department table
  const tableBody = document.getElementById('dept-table-body');
  tableBody.innerHTML = results.departments.map(dept => `
    <tr>
      <td class="dept-name">${dept.name}</td>
      <td class="dept-respondents">${dept.respondents}</td>
      <td class="dept-score">
        <span class="score-badge" style="background:${dept.maturity.color}">${dept.overall}/5</span>
      </td>
      <td class="dept-label" style="color:${dept.maturity.color}">${dept.maturity.label}</td>
    </tr>
  `).join('');

  // Company score
  document.getElementById('company-score').textContent = results.company.overall;
  document.getElementById('company-label').textContent = results.company.maturity.label;
  document.getElementById('company-respondents').textContent = results.company.totalRespondents;

  // Comparison chart
  const chartDatasets = [
    { label: 'Company Average', scores: results.company.areaScores },
    ...results.departments.map(d => ({ label: d.name, scores: d.areaScores }))
  ];
  createComparisonRadarChart('comparison-chart', chartDatasets);
}

function loadSampleData() {
  state.profile = {
    name: 'Sample User',
    role: 'HOD',
    department: 'Information Technology',
    division: 'Application Development'
  };
  localStorage.setItem('jaiz_profile', JSON.stringify(state.profile));

  const sampleAnswers = {};
  AREAS.forEach(area => {
    area.questions.forEach(q => {
      sampleAnswers[q.id] = Math.floor(Math.random() * 3) + 2; // 2-4
    });
  });
  state.answers = sampleAnswers;
  localStorage.setItem('jaiz_answers', JSON.stringify(state.answers));

  showScreen('results');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', init);
