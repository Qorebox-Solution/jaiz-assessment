let radarChart = null;

const NAVY = '#0072FE';
const NAVY_FILL = 'rgba(0, 114, 254, 0.14)';
const COMPARE = '#0F1B2D';
const INK_3 = '#8A94A6';
const GRID = 'rgba(15, 27, 45, 0.08)';

// Split "Data Management & Analytics" into ["Data Management", "& Analytics"] so labels don't collide.
function wrapLabel(name) {
  const parts = name.split(' & ');
  return parts.length === 2 ? [parts[0], '& ' + parts[1]] : name;
}

function createRadarChart(canvasId, areaScores, comparisonScores = null) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;

  if (radarChart) {
    radarChart.destroy();
    radarChart = null;
  }

  const datasets = [{
    label: 'Your department',
    data: areaScores.map(a => a.score),
    backgroundColor: NAVY_FILL,
    borderColor: NAVY,
    borderWidth: 2,
    pointBackgroundColor: NAVY,
    pointBorderColor: '#fff',
    pointBorderWidth: 2,
    pointRadius: 4,
    pointHoverRadius: 6
  }];

  if (comparisonScores) {
    datasets.push({
      label: 'Company average',
      data: comparisonScores.map(a => a.score),
      backgroundColor: 'transparent',
      borderColor: COMPARE,
      borderWidth: 2,
      borderDash: [5, 4],
      pointBackgroundColor: '#fff',
      pointBorderColor: COMPARE,
      pointBorderWidth: 1.5,
      pointRadius: 3
    });
  }

  radarChart = new Chart(canvas, {
    type: 'radar',
    data: { labels: areaScores.map(a => wrapLabel(a.name)), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      animation: { duration: 500 },
      layout: { padding: 4 },
      scales: {
        r: {
          min: 0,
          max: 5,
          ticks: { stepSize: 1, display: true, font: { family: 'Inter', size: 10 }, color: INK_3, backdropColor: 'transparent', z: 1 },
          pointLabels: { font: { family: 'Inter', size: 11, weight: '500' }, color: '#475467', padding: 10 },
          grid: { color: GRID },
          angleLines: { color: GRID }
        }
      },
      plugins: {
        legend: {
          display: comparisonScores !== null,
          position: 'bottom',
          labels: { font: { family: 'Inter', size: 12 }, color: '#475467', usePointStyle: true, pointStyle: 'line', padding: 18 }
        },
        tooltip: {
          backgroundColor: '#0F1B2D',
          titleFont: { family: 'Inter', weight: '600' },
          bodyFont: { family: 'Inter' },
          padding: 10,
          callbacks: {
            title: (items) => [].concat(items[0].label).join(' '),
            label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}/5`
          }
        }
      }
    }
  });

  return radarChart;
}

function getRadarChart() {
  return radarChart;
}

export { createRadarChart, getRadarChart };
