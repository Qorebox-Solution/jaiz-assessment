import { AREAS } from './questions.js';
import { categoryLabel, personLabel } from './org.js';

async function downloadPDF(profile, areaScores, overall, maturityLabel, aiReport) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  function checkNewPage(needed = 30) {
    if (y + needed > 270) {
      doc.addPage();
      y = 20;
    }
  }

  // Cover
  doc.setFillColor(7, 22, 51);
  doc.rect(0, 0, pageWidth, 60, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.text('Digital & AI Maturity Assessment', margin, 30);
  doc.setFontSize(14);
  doc.setFont(undefined, 'normal');
  doc.text('Self-assessment report', margin, 42);
  doc.setFontSize(10);
  doc.text(new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' }), margin, 52);

  y = 75;
  doc.setTextColor(0, 0, 0);

  // Profile
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('Assessment Profile', margin, y);
  y += 8;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Role: ${personLabel(profile)}`, margin, y); y += 6;
  doc.text(`Category: ${categoryLabel(profile.role)}`, margin, y); y += 6;
  doc.text(`Department: ${profile.department || 'Not specified'}`, margin, y); y += 6;
  doc.text(`Division: ${profile.division || 'Not specified'}`, margin, y); y += 12;

  // Overall score
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('Overall Maturity Score', margin, y);
  y += 8;
  doc.setFontSize(20);
  doc.setTextColor(0, 98, 230);
  doc.text(`${overall}/5 — ${maturityLabel}`, margin, y);
  doc.setTextColor(0, 0, 0);
  y += 15;

  // Radar chart
  const radarCanvas = document.getElementById('radar-chart');
  if (radarCanvas) {
    try {
      const imgData = radarCanvas.toDataURL('image/png');
      const chartSize = 100;
      doc.addImage(imgData, 'PNG', (pageWidth - chartSize) / 2, y, chartSize, chartSize);
      y += chartSize + 10;
    } catch (e) {
      // skip chart if canvas capture fails
    }
  }

  // Scores by area
  checkNewPage(50);
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('Scores by Area', margin, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  areaScores.forEach(area => {
    checkNewPage(8);
    const scoreText = area.score > 0 ? `${area.score}/5 (${area.maturity.label})` : 'Not assessed';
    doc.text(`${area.name}: ${scoreText}`, margin, y);
    y += 6;
  });
  y += 8;

  // All answers
  checkNewPage(20);
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('All Answers', margin, y);
  y += 8;

  const answers = JSON.parse(localStorage.getItem('jaiz_answers') || '{}');
  doc.setFontSize(9);
  AREAS.forEach(area => {
    checkNewPage(20);
    doc.setFont(undefined, 'bold');
    doc.text(area.name, margin, y);
    y += 6;
    doc.setFont(undefined, 'normal');
    area.questions.forEach(q => {
      checkNewPage(12);
      const answer = answers[q.id];
      const answerText = answer === 'unsure' ? 'Not sure' : (answer ? `Level ${answer}` : 'Not answered');
      const lines = doc.splitTextToSize(`Q: ${q.text} — ${answerText}`, contentWidth);
      doc.text(lines, margin, y);
      y += lines.length * 4 + 2;
    });
    y += 4;
  });

  // Additional comments
  const comments = (localStorage.getItem('jaiz_comments') || '').trim();
  if (comments) {
    checkNewPage(30);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Additional Comments', margin, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.splitTextToSize(comments, contentWidth).forEach(line => {
      checkNewPage(5);
      doc.text(line, margin, y);
      y += 4;
    });
    y += 8;
  }

  // AI Report
  if (aiReport) {
    checkNewPage(30);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('AI Advisory Report', margin, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    const reportLines = doc.splitTextToSize(aiReport.replace(/[#*]/g, '').trim(), contentWidth);
    reportLines.forEach(line => {
      checkNewPage(5);
      doc.text(line, margin, y);
      y += 4;
    });
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.text(`Digital & AI Maturity Assessment — Page ${i} of ${pageCount}`, margin, 290);
  }

  doc.save(`maturity-${(profile.department || 'organisation').replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`);
}

function downloadPNG() {
  const radarCanvas = document.getElementById('radar-chart');
  if (!radarCanvas) return;

  const link = document.createElement('a');
  link.download = `maturity-radar-${Date.now()}.png`;
  link.href = radarCanvas.toDataURL('image/png');
  link.click();
}

function downloadCSV(profile, areaScores) {
  const answers = JSON.parse(localStorage.getItem('jaiz_answers') || '{}');
  let csv = 'Section,Item,Value\n';

  csv += `Profile,Role,"${personLabel(profile).replace(/"/g, '""')}"\n`;
  csv += `Profile,Category,"${categoryLabel(profile.role)}"\n`;
  csv += `Profile,Department,"${profile.department || ''}"\n`;
  csv += `Profile,Division,"${profile.division || ''}"\n`;
  csv += `Profile,Date,${new Date().toISOString()}\n\n`;

  csv += 'Area,Score,Maturity Level\n';
  areaScores.forEach(a => {
    csv += `"${a.name}",${a.score},"${a.maturity.label}"\n`;
  });
  csv += '\n';

  csv += 'Area,Question,Answer\n';
  AREAS.forEach(area => {
    area.questions.forEach(q => {
      const ans = answers[q.id];
      const val = ans === 'unsure' ? 'Not sure' : (ans || 'Not answered');
      csv += `"${area.name}","${q.text}",${val}\n`;
    });
  });

  const comments = (localStorage.getItem('jaiz_comments') || '').trim();
  if (comments) {
    csv += `\nAdditional Comments\n"${comments.replace(/"/g, '""')}"\n`;
  }

  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.download = `maturity-${(profile.department || 'organisation').replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.csv`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
}

function copySummary(profile, areaScores, overall, maturityLabel) {
  const topAreas = [...areaScores].filter(a => a.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  const bottomAreas = [...areaScores].filter(a => a.score > 0).sort((a, b) => a.score - b.score).slice(0, 3);

  let text = `DIGITAL & AI MATURITY ASSESSMENT\n`;
  text += `${'='.repeat(45)}\n\n`;
  text += `Assessed by: ${personLabel(profile)} (${categoryLabel(profile.role)})\n`;
  if (profile.department) text += `Department: ${profile.department}${profile.division ? ` | Division: ${profile.division}` : ''}\n`;
  text += `Date: ${new Date().toLocaleDateString('en-NG')}\n\n`;
  text += `Overall Score: ${overall}/5 (${maturityLabel})\n\n`;

  if (topAreas.length > 0) {
    text += `Strongest Areas:\n`;
    topAreas.forEach(a => { text += `  • ${a.name}: ${a.score}/5\n`; });
    text += '\n';
  }
  if (bottomAreas.length > 0) {
    text += `Focus Areas:\n`;
    bottomAreas.forEach(a => { text += `  • ${a.name}: ${a.score}/5\n`; });
  }

  const comments = (localStorage.getItem('jaiz_comments') || '').trim();
  if (comments) text += `\nComments:\n${comments}\n`;

  navigator.clipboard.writeText(text);
  return text;
}

function saveAnswers() {
  const data = {
    version: 1,
    timestamp: new Date().toISOString(),
    profile: JSON.parse(localStorage.getItem('jaiz_profile') || '{}'),
    answers: JSON.parse(localStorage.getItem('jaiz_answers') || '{}'),
    comments: localStorage.getItem('jaiz_comments') || '',
    aiReport: localStorage.getItem('jaiz_ai_report') || null
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.download = `maturity-assessment-${Date.now()}.json`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
}

function loadAnswers(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.profile) localStorage.setItem('jaiz_profile', JSON.stringify(data.profile));
        if (data.answers) localStorage.setItem('jaiz_answers', JSON.stringify(data.answers));
        if (data.aiReport) localStorage.setItem('jaiz_ai_report', data.aiReport);
        if (data.comments) localStorage.setItem('jaiz_comments', data.comments);
        else localStorage.removeItem('jaiz_comments');
        resolve(data);
      } catch (err) {
        reject(new Error('Invalid file format'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsText(file);
  });
}

function clearEverything() {
  localStorage.removeItem('jaiz_profile');
  localStorage.removeItem('jaiz_answers');
  localStorage.removeItem('jaiz_ai_report');
  localStorage.removeItem('jaiz_api_key');
  localStorage.removeItem('jaiz_comments');
  localStorage.removeItem('jaiz_submitted_id');
}

export { downloadPDF, downloadPNG, downloadCSV, copySummary, saveAnswers, loadAnswers, clearEverything };
