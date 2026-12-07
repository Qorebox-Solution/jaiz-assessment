let radarChart = null;
let comparisonChart = null;

const JAIZ_GREEN = '#004080';
const JAIZ_GREEN_LIGHT = 'rgba(0, 64, 128, 0.15)';
const JAIZ_GOLD = '#FFBF00';
const JAIZ_GOLD_LIGHT = 'rgba(255, 191, 0, 0.15)';

function createRadarChart(canvasId, areaScores, comparisonScores = null) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  if (radarChart) {
    radarChart.destroy();
    radarChart = null;
  }

  const labels = areaScores.map(a => a.name);
  const data = areaScores.map(a => a.score);

  const datasets = [
    {
      label: 'Your Score',
      data: data,
      backgroundColor: JAIZ_GREEN_LIGHT,
      borderColor: JAIZ_GREEN,
      borderWidth: 2,
      pointBackgroundColor: JAIZ_GREEN,
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 5,
      pointHoverRadius: 7
    }
  ];

  if (comparisonScores) {
    datasets.push({
      label: 'Comparison',
      data: comparisonScores.map(a => a.score),
      backgroundColor: JAIZ_GOLD_LIGHT,
      borderColor: JAIZ_GOLD,
      borderWidth: 2,
      pointBackgroundColor: JAIZ_GOLD,
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderDash: [5, 5]
    });
  }

  radarChart = new Chart(canvas, {
    type: 'radar',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        r: {
          beginAtZero: true,
          min: 0,
          max: 5,
          ticks: {
            stepSize: 1,
            font: { size: 11 },
            backdropColor: 'transparent'
          },
          pointLabels: {
            font: { size: 11, weight: '500' },
            padding: 15
          },
          grid: {
            color: 'rgba(0,0,0,0.08)'
          },
          angleLines: {
            color: 'rgba(0,0,0,0.08)'
          }
        }
      },
      plugins: {
        legend: {
          display: comparisonScores !== null,
          position: 'bottom',
          labels: { font: { size: 12 }, padding: 20 }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}/5`
          }
        }
      }
    }
  });

  return radarChart;
}

function createComparisonRadarChart(canvasId, datasets) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  if (comparisonChart) {
    comparisonChart.destroy();
    comparisonChart = null;
  }

  const colors = [
    { bg: 'rgba(0, 64, 128, 0.15)', border: '#004080' },
    { bg: 'rgba(255, 191, 0, 0.15)', border: '#FFBF00' },
    { bg: 'rgba(59, 130, 246, 0.15)', border: '#3b82f6' },
    { bg: 'rgba(239, 68, 68, 0.15)', border: '#ef4444' },
    { bg: 'rgba(168, 85, 247, 0.15)', border: '#a855f7' },
    { bg: 'rgba(20, 184, 166, 0.15)', border: '#14b8a6' }
  ];

  const chartDatasets = datasets.map((ds, i) => ({
    label: ds.label,
    data: ds.scores.map(a => a.score),
    backgroundColor: colors[i % colors.length].bg,
    borderColor: colors[i % colors.length].border,
    borderWidth: 2,
    pointBackgroundColor: colors[i % colors.length].border,
    pointBorderColor: '#fff',
    pointBorderWidth: 1,
    pointRadius: 3
  }));

  comparisonChart = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: datasets[0]?.scores.map(a => a.name) || [],
      datasets: chartDatasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        r: {
          beginAtZero: true,
          min: 0,
          max: 5,
          ticks: { stepSize: 1, font: { size: 10 }, backdropColor: 'transparent' },
          pointLabels: { font: { size: 10 }, padding: 10 },
          grid: { color: 'rgba(0,0,0,0.08)' },
          angleLines: { color: 'rgba(0,0,0,0.08)' }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { size: 11 }, padding: 15 }
        }
      }
    }
  });

  return comparisonChart;
}

function getRadarChart() {
  return radarChart;
}

function getComparisonChart() {
  return comparisonChart;
}

export { createRadarChart, createComparisonRadarChart, getRadarChart, getComparisonChart };
