import { AREAS } from './questions.js';

const MATURITY_LABELS = [
  { min: 0, max: 1.5, label: 'Ad-hoc', color: '#C2493A', description: 'No formal approach. Activities are reactive and uncoordinated.' },
  { min: 1.5, max: 2.5, label: 'Emerging', color: '#DB8B2B', description: 'Initial awareness and early-stage activities beginning to form.' },
  { min: 2.5, max: 3.5, label: 'Defined', color: '#D9AE2C', description: 'Structured approach in place with documented processes and clear ownership.' },
  { min: 3.5, max: 4.5, label: 'Managed', color: '#0072FE', description: 'Actively managed with metrics, regular reviews, and continuous improvement.' },
  { min: 4.5, max: 5.1, label: 'Optimised', color: '#0A2A66', description: 'Industry-leading practices fully embedded and continuously evolving.' }
];

function getMaturityLabel(score) {
  if (score === 0) return MATURITY_LABELS[0];
  return MATURITY_LABELS.find(l => score >= l.min && score < l.max) || MATURITY_LABELS[4];
}

function calculateAreaScores(answers) {
  return AREAS.map(area => {
    const areaAnswers = area.questions
      .map(q => answers[q.id])
      .filter(a => a !== undefined && a !== null && a !== 'unsure');

    const score = areaAnswers.length > 0
      ? areaAnswers.reduce((sum, val) => sum + val, 0) / areaAnswers.length
      : 0;

    return {
      id: area.id,
      name: area.name,
      icon: area.icon,
      score: Math.round(score * 10) / 10,
      answered: areaAnswers.length,
      total: area.questions.length,
      maturity: getMaturityLabel(score)
    };
  });
}

function calculateOverallScore(areaScores) {
  const scored = areaScores.filter(a => a.score > 0);
  if (scored.length === 0) return 0;
  const avg = scored.reduce((sum, a) => sum + a.score, 0) / scored.length;
  return Math.round(avg * 10) / 10;
}

function getTopAreas(areaScores, n = 3) {
  return [...areaScores]
    .filter(a => a.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

function getBottomAreas(areaScores, n = 3) {
  return [...areaScores]
    .filter(a => a.score > 0)
    .sort((a, b) => a.score - b.score)
    .slice(0, n);
}

function generateStandoutText(areaScores, overall) {
  const top = getTopAreas(areaScores, 2);
  const bottom = getBottomAreas(areaScores, 2);
  const maturity = getMaturityLabel(overall);
  const answered = areaScores.filter(a => a.score > 0).length;

  if (answered === 0) return 'Complete the assessment to see your results.';

  let text = `With an overall maturity score of ${overall}/5 (${maturity.label}), `;

  if (top.length > 0) {
    text += `your strongest areas are ${top.map(a => a.name).join(' and ')} `;
    text += `(${top.map(a => a.score + '/5').join(' and ')}). `;
  }

  if (bottom.length > 0 && bottom[0].id !== top[0]?.id) {
    text += `Your biggest opportunities for growth are in ${bottom.map(a => a.name).join(' and ')} `;
    text += `(${bottom.map(a => a.score + '/5').join(' and ')}). `;
  }

  const gap = top.length > 0 && bottom.length > 0 ? top[0].score - bottom[bottom.length - 1].score : 0;
  if (gap > 2) {
    text += 'There is a significant gap between your strongest and weakest areas, suggesting uneven digital maturity across the organisation.';
  } else if (gap > 1) {
    text += 'The moderate variation across areas suggests some parts of the organisation are further ahead in their digital journey.';
  } else if (answered >= 6) {
    text += 'Your scores are relatively consistent across areas, suggesting a balanced approach to digital maturity.';
  }

  return text;
}

function aggregateAssessments(assessments) {
  const departments = {};

  assessments.forEach(assessment => {
    const dept = assessment.profile.department || 'Not specified';
    if (!departments[dept]) {
      departments[dept] = { name: dept, assessments: [], areaScores: {} };
    }
    departments[dept].assessments.push(assessment);

    const scores = calculateAreaScores(assessment.answers);
    scores.forEach(areaScore => {
      if (!departments[dept].areaScores[areaScore.id]) {
        departments[dept].areaScores[areaScore.id] = [];
      }
      if (areaScore.score > 0) {
        departments[dept].areaScores[areaScore.id].push(areaScore.score);
      }
    });
  });

  const deptResults = Object.values(departments).map(dept => {
    const avgByArea = AREAS.map(area => {
      const scores = dept.areaScores[area.id] || [];
      const avg = scores.length > 0 ? scores.reduce((s, v) => s + v, 0) / scores.length : 0;
      return { id: area.id, name: area.name, score: Math.round(avg * 10) / 10 };
    });
    const overall = calculateOverallScore(avgByArea);
    return {
      name: dept.name,
      respondents: dept.assessments.length,
      areaScores: avgByArea,
      overall,
      maturity: getMaturityLabel(overall)
    };
  });

  const companyByArea = AREAS.map(area => {
    const allScores = deptResults
      .map(d => d.areaScores.find(a => a.id === area.id)?.score || 0)
      .filter(s => s > 0);
    const avg = allScores.length > 0 ? allScores.reduce((s, v) => s + v, 0) / allScores.length : 0;
    return { id: area.id, name: area.name, score: Math.round(avg * 10) / 10 };
  });

  const companyOverall = calculateOverallScore(companyByArea);

  return {
    departments: deptResults,
    company: {
      areaScores: companyByArea,
      overall: companyOverall,
      maturity: getMaturityLabel(companyOverall),
      totalRespondents: assessments.length
    }
  };
}

export {
  MATURITY_LABELS,
  getMaturityLabel,
  calculateAreaScores,
  calculateOverallScore,
  getTopAreas,
  getBottomAreas,
  generateStandoutText,
  aggregateAssessments
};
