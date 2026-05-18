// ──────────────────────────────────────────────
// 유틸리티 — Chart.js 공통 설정
// ──────────────────────────────────────────────
import { Chart, registerables } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { BoxPlotController, BoxAndWiskers } from '@sgratzl/chartjs-chart-boxplot';

// Chart.js 모듈 등록
Chart.register(...registerables, ChartDataLabels, BoxPlotController, BoxAndWiskers);

// 다크 모드 기반 전역 테마 설정
Chart.defaults.color = '#94a3b8'; // text-secondary
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.font.size = 12;

Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 23, 42, 0.9)'; // 툴팁 다크 배경
Chart.defaults.plugins.tooltip.titleColor = '#f8fafc';
Chart.defaults.plugins.tooltip.bodyColor = '#e2e8f0';
Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,0.1)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.displayColors = true;

// 범례 기본 설정
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 8;
Chart.defaults.plugins.legend.labels.padding = 20;

// 데이터 레이블 기본 설정 (기본적으로는 숨김, 필요한 차트에서만 활성화)
Chart.defaults.plugins.datalabels.display = false;
Chart.defaults.plugins.datalabels.color = '#fff';
Chart.defaults.plugins.datalabels.font = { weight: 'bold', size: 10 };

// 차트 공통 팔레트
export const CHART_COLORS = {
  blue: '#3b82f6',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#ef4444',
  cyan: '#06b6d4',
  gray: '#64748b'
};

/**
 * 듀얼 축 바+라인 콤보 차트 생성 헬퍼
 */
export function createComboChart(canvasId, labels, barData, lineData, barLabel, lineLabel) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // 바 차트 그라디언트
  const barGradient = ctx.createLinearGradient(0, 0, 0, 400);
  barGradient.addColorStop(0, 'rgba(99, 102, 241, 0.8)'); // indigo
  barGradient.addColorStop(1, 'rgba(99, 102, 241, 0.1)');

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          type: 'line',
          label: lineLabel,
          data: lineData,
          borderColor: CHART_COLORS.emerald,
          backgroundColor: CHART_COLORS.emerald,
          borderWidth: 2,
          tension: 0.3,
          pointRadius: 4,
          pointHoverRadius: 6,
          yAxisID: 'y1',
          order: 1
        },
        {
          type: 'bar',
          label: barLabel,
          data: barData,
          backgroundColor: barGradient,
          borderColor: CHART_COLORS.indigo,
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: 'y',
          order: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      scales: {
        x: {
          grid: { display: false, drawBorder: false }
        },
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          title: { display: true, text: barLabel, font: { size: 10 } }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          grid: { drawOnChartArea: false }, // 오른쪽 축의 그리드는 숨김
          title: { display: true, text: lineLabel, font: { size: 10 } }
        }
      },
      plugins: {
        datalabels: {
          display: function(context) {
            return context.dataset.type === 'line'; // 라인 차트 포인트에만 레이블 표시
          },
          align: 'top',
          offset: 4,
          formatter: (val) => {
            return val >= 100000000 ? (val / 100000000).toFixed(0) + '억' : val;
          }
        }
      }
    }
  });
}

/**
 * Scatter Plot(산점도) 생성 헬퍼
 */
export function createScatterChart(canvasId, datasetLabel, dataPoints, xLabel, yLabel, formatY = false) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  return new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [{
        label: datasetLabel,
        data: dataPoints, // [{x, y}, {x, y}] 형태
        backgroundColor: 'rgba(16, 185, 129, 0.6)', // emerald with opacity
        borderColor: CHART_COLORS.emerald,
        borderWidth: 1,
        pointRadius: 4,
        pointHoverRadius: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          type: 'linear',
          position: 'bottom',
          title: { display: true, text: xLabel, font: { size: 11 } },
          grid: { color: 'rgba(255, 255, 255, 0.05)' }
        },
        y: {
          type: 'linear',
          position: 'left',
          title: { display: true, text: yLabel, font: { size: 11 } },
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: {
            callback: function(value) {
              return formatY && value >= 100000000 ? (value / 100000000) + '억' : value;
            }
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (context) => {
              const xVal = context.raw.x.toLocaleString();
              let yVal = context.raw.y;
              yVal = formatY && yVal >= 100000000 ? (yVal / 100000000).toFixed(1) + '억' : yVal.toLocaleString();
              return `${xLabel}: ${xVal} / ${yLabel}: ${yVal}`;
            }
          }
        },
        datalabels: { display: false }
      }
    }
  });
}

/**
 * 히스토그램 생성 헬퍼 (Bar 차트로 구현)
 */
export function createHistogramChart(canvasId, label, bins, binCounts, color = CHART_COLORS.indigo) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // Create gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0.1)');

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: bins, // 구간 라벨 (예: "0-100", "100-200")
      datasets: [{
        label: label,
        data: binCounts,
        backgroundColor: gradient,
        borderColor: color,
        borderWidth: 1,
        barPercentage: 1.0,
        categoryPercentage: 1.0,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: { maxRotation: 45, minRotation: 45, font: { size: 10 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          title: { display: true, text: '빈도(건수)', font: { size: 10 } }
        }
      },
    }
  });
}

/**
 * 도넛 차트 생성 헬퍼
 */
export function createDoughnutChart(canvasId, labels, dataCounts, colors) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: dataCounts,
        backgroundColor: colors || Object.values(CHART_COLORS),
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.2)',
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#f8fafc', font: { size: 11 } }
        },
        datalabels: {
          display: true,
          color: '#fff',
          formatter: (value, ctx) => {
            const total = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
            const percentage = Math.round((value / total) * 100);
            return percentage >= 3 ? percentage + '%' : ''; // 3% 이상일 때만 표시
          }
        }
      }
    }
  });
}

/**
 * Box Plot 생성 헬퍼
 */
export function createBoxPlot(canvasId, labels, boxData, yLabel, formatY = false) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  return new Chart(ctx, {
    type: 'boxplot',
    data: {
      labels: labels,
      datasets: [{
        label: '공사비 분포',
        backgroundColor: 'rgba(99, 102, 241, 0.2)', // indigo light
        borderColor: CHART_COLORS.indigo,
        borderWidth: 1,
        outlierBackgroundColor: CHART_COLORS.rose,
        outlierRadius: 3,
        itemBackgroundColor: CHART_COLORS.indigo,
        data: boxData // [ [1,2,3], [4,5,6] ] 형태
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          title: { display: true, text: yLabel, font: { size: 11 } },
          ticks: {
            callback: function(value) {
              return formatY && value >= 100000000 ? (value / 100000000) + '억' : value;
            }
          }
        }
      },
      plugins: {
        datalabels: { display: false },
        tooltip: {
          callbacks: {
            boxplotLabel: function(context) {
              // 플러그인이 제공하는 기본 툴팁 포맷 유지
              return ''; 
            }
          }
        }
      }
    }
  });
}
