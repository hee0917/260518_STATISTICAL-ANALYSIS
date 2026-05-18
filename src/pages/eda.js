// ──────────────────────────────────────────────
// Phase 3: 데이터 탐색 (EDA) - 분포 분석
// ──────────────────────────────────────────────
import store from '../modules/dataStore.js';
import { createComboChart, createScatterChart, createHistogramChart, createDoughnutChart, createBoxPlot, CHART_COLORS } from '../utils/chartConfig.js';
import { Chart } from 'chart.js';

let chartInstances = [];

export function renderEDA(container) {
  chartInstances.forEach(chart => chart.destroy());
  chartInstances = [];

  const data = store.processedData;
  if (!data || data.length === 0) {
    container.innerHTML = '<div class="page-content">데이터가 없습니다.</div>';
    return;
  }

  container.innerHTML = `
    <div class="page-content fade-in">
      
      <!-- 1. 지역별 차트 & 산점도 영역 -->
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); margin-bottom: var(--space-4);">
        
        <div class="card">
          <h3 class="chart-title">위치시도별 사업 수 및 평균 공사비</h3>
          <div class="chart-container" style="position: relative; height: 350px; width: 100%;">
            <canvas id="chart-location"></canvas>
          </div>
        </div>

        <div class="card">
          <h3 class="chart-title">연면적 vs 총공사비 상관관계</h3>
          <div class="chart-container" style="position: relative; height: 350px; width: 100%;">
            <canvas id="chart-scatter-area-cost"></canvas>
          </div>
        </div>

      </div>

      <!-- 2. 히스토그램 패널 영역 -->
      <div class="card">
        <h3 class="chart-title">주요 연속형 변수 분포 (히스토그램)</h3>
        <div class="grid gap-4" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));">
          
          <div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 8px; text-align: center;">총공사비 분포</div>
            <div class="chart-container" style="position: relative; height: 200px; width: 100%;">
              <canvas id="hist-cost"></canvas>
            </div>
          </div>
          
          <div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 8px; text-align: center;">연면적 분포</div>
            <div class="chart-container" style="position: relative; height: 200px; width: 100%;">
              <canvas id="hist-area"></canvas>
            </div>
          </div>
          
          <div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 8px; text-align: center;">공사기간 분포</div>
            <div class="chart-container" style="position: relative; height: 200px; width: 100%;">
              <canvas id="hist-duration"></canvas>
            </div>
          </div>

        </div>
      </div>

      <!-- 3. 범주형 변수 시각화 영역 (Phase 3.3) -->
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); margin-top: var(--space-4);">
        
        <div class="card">
          <h3 class="chart-title">범주형 주요 변수 비율 (도넛 차트)</h3>
          <div class="grid gap-2" style="grid-template-columns: 1fr 1fr;">
            <div>
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 8px; text-align: center;">시설구분</div>
              <div class="chart-container" style="position: relative; height: 220px; width: 100%;">
                <canvas id="chart-doughnut-facility"></canvas>
              </div>
            </div>
            <div>
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 8px; text-align: center;">신증축구분</div>
              <div class="chart-container" style="position: relative; height: 220px; width: 100%;">
                <canvas id="chart-doughnut-new"></canvas>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex justify-between items-center" style="margin-bottom: var(--space-4); border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-2);">
            <h3 class="chart-title" style="margin-bottom: 0; border: none; padding: 0;">범주형 그룹별 총공사비 분포 (Box Plot)</h3>
            <select id="boxplot-selector" class="form-select" style="width: auto; padding: 4px 8px; font-size: 0.8rem;">
              <option value="X07_구조">구조별</option>
              <option value="X34_냉난방방식">냉난방방식별</option>
              <option value="X27_내진등급">내진등급별</option>
              <option value="X25_지반구분">지반구분별</option>
            </select>
          </div>
          <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
            <canvas id="chart-boxplot"></canvas>
          </div>
        </div>

      </div>

      <!-- 4. 기술통계량 테이블 영역 (Phase 3.4) -->
      <div class="card" style="margin-top: var(--space-4);">
        <h3 class="chart-title">주요 연속형 변수 기술통계량 (Descriptive Statistics)</h3>
        <div class="table-responsive" style="overflow-x: auto;">
          <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: right;">
            <thead>
              <tr style="border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary); font-size: 0.9rem;">
                <th style="text-align: left; padding: var(--space-2);">변수명</th>
                <th style="padding: var(--space-2);">데이터 수 (N)</th>
                <th style="padding: var(--space-2);">평균 (Mean)</th>
                <th style="padding: var(--space-2);">표준편차 (Std)</th>
                <th style="padding: var(--space-2);">최소값 (Min)</th>
                <th style="padding: var(--space-2);">최대값 (Max)</th>
              </tr>
            </thead>
            <tbody id="stats-table-body" style="font-size: 0.95rem;">
              <!-- 테이블 행이 동적으로 렌더링됩니다 -->
            </tbody>
          </table>
        </div>
      </div>

      <!-- 5. 시계열 및 특수 차트 영역 (Phase 3.5) -->
      <div class="chart-grid" style="grid-template-columns: 1fr 1fr; margin-top: var(--space-4);">
        <div class="card">
          <h3 class="chart-title">연도별 평균 총공사비 추이</h3>
          <div class="chart-container" style="height: 300px;">
            <canvas id="chart-timeseries-cost"></canvas>
          </div>
        </div>
        <div class="card">
          <h3 class="chart-title">면적당 공사비 단가 분포 (원/㎡)</h3>
          <div class="chart-container" style="height: 300px;">
            <canvas id="chart-unitcost-hist"></canvas>
          </div>
        </div>
      </div>

    </div>
  `;

  setTimeout(() => {
    renderLocationChart();
    renderScatterChart();
    renderHistograms();
    renderDoughnutCharts();
    initBoxPlotInteraction();
    renderStatsTable();
    renderTimeSeriesChart();
    renderUnitCostHistogram();
  }, 50);
}

// ──────────────────────────────────────────────
// 차트 렌더링 함수들
// ──────────────────────────────────────────────

function renderLocationChart() {
  const groups = store.getGroupedValues('X05_위치시도', 'Y001_총공사비');
  const labels = Object.keys(groups).sort((a,b) => groups[b].length - groups[a].length);
  
  const counts = [];
  const averages = [];

  for (const label of labels) {
    const vals = groups[label];
    counts.push(vals.length);
    averages.push(vals.reduce((a,b) => a+b, 0) / vals.length);
  }

  // 데이터가 많으면 상위 12개만 표시
  const topN = 12;
  const chart = createComboChart(
    'chart-location',
    labels.slice(0, topN),
    counts.slice(0, topN),
    averages.slice(0, topN),
    '사업 수 (건)',
    '평균 공사비 (원)'
  );
  chartInstances.push(chart);
}

function renderScatterChart() {
  const pair = store.getPairedValues('X11_연면적(M2)', 'Y001_총공사비');
  const dataPoints = pair.x.map((xVal, idx) => ({
    x: xVal,
    y: pair.y[idx]
  }));

  const chart = createScatterChart(
    'chart-scatter-area-cost',
    '사업 건',
    dataPoints,
    '연면적 (㎡)',
    '총공사비 (원)',
    true // format Y as 억
  );
  chartInstances.push(chart);
}

function renderHistograms() {
  const costVals = store.getNumericValues('Y001_총공사비');
  const areaVals = store.getNumericValues('X11_연면적(M2)');
  const durationVals = store.getNumericValues('X22_공사기간(일)');

  const histCost = buildHistogramData(costVals, 15, true); // 억 단위로 변환
  const histArea = buildHistogramData(areaVals, 15);
  const histDuration = buildHistogramData(durationVals, 15);

  chartInstances.push(createHistogramChart('hist-cost', '빈도', histCost.bins, histCost.counts, CHART_COLORS.amber));
  chartInstances.push(createHistogramChart('hist-area', '빈도', histArea.bins, histArea.counts, CHART_COLORS.blue));
  chartInstances.push(createHistogramChart('hist-duration', '빈도', histDuration.bins, histDuration.counts, CHART_COLORS.violet));
}

/**
 * 간단한 히스토그램 Bin 계산 헬퍼
 */
function buildHistogramData(values, binCount = 10, isCost = false) {
  if (values.length === 0) return { bins: [], counts: [] };
  
  const min = Math.min(...values);
  const max = Math.max(...values);
  const binWidth = (max - min) / binCount;
  
  const counts = new Array(binCount).fill(0);
  
  for (const v of values) {
    let idx = Math.floor((v - min) / binWidth);
    if (idx === binCount) idx--; // max 값 처리
    counts[idx]++;
  }

  const bins = [];
  for (let i = 0; i < binCount; i++) {
    const start = min + i * binWidth;
    const end = start + binWidth;
    
    if (isCost) {
      bins.push(`${Math.round(start / 100000000)}억-${Math.round(end / 100000000)}억`);
    } else {
      bins.push(`${Math.round(start).toLocaleString()}~${Math.round(end).toLocaleString()}`);
    }
  }

  return { bins, counts };
}

// ──────────────────────────────────────────────
// 범주형 변수 차트 렌더링 (Phase 3.3)
// ──────────────────────────────────────────────

function renderDoughnutCharts() {
  const facilityGroups = store.getGroupedValues('X01_시설구분', 'Y001_총공사비');
  const facilityLabels = Object.keys(facilityGroups);
  const facilityCounts = facilityLabels.map(l => facilityGroups[l].length);

  const newGroups = store.getGroupedValues('X04_신증축구분', 'Y001_총공사비');
  const newLabels = Object.keys(newGroups);
  const newCounts = newLabels.map(l => newGroups[l].length);

  chartInstances.push(
    createDoughnutChart('chart-doughnut-facility', facilityLabels, facilityCounts)
  );

  chartInstances.push(
    createDoughnutChart(
      'chart-doughnut-new', 
      newLabels, 
      newCounts, 
      [CHART_COLORS.emerald, CHART_COLORS.amber, CHART_COLORS.rose]
    )
  );
}

let activeBoxPlot = null;

function initBoxPlotInteraction() {
  const selector = document.getElementById('boxplot-selector');
  if (!selector) return;

  // 최초 렌더링
  renderBoxPlot(selector.value);

  // 이벤트 바인딩
  selector.addEventListener('change', (e) => {
    renderBoxPlot(e.target.value);
  });
}

function renderBoxPlot(catCol) {
  if (activeBoxPlot) {
    activeBoxPlot.destroy();
    chartInstances = chartInstances.filter(c => c !== activeBoxPlot);
  }

  // BoxPlot을 위한 그룹핑 (배열의 배열 형태)
  const groups = store.getGroupedValues(catCol, 'Y001_총공사비');
  
  // 데이터 건수가 많은 순으로 정렬 (최대 10개만)
  const sortedLabels = Object.keys(groups).sort((a,b) => groups[b].length - groups[a].length).slice(0, 10);
  
  const boxData = [];
  for (const label of sortedLabels) {
    boxData.push(groups[label]); // 각 요소는 숫자 배열
  }

  activeBoxPlot = createBoxPlot(
    'chart-boxplot',
    sortedLabels,
    boxData,
    '총공사비 (원)',
    true // format Y as 억
  );
  chartInstances.push(activeBoxPlot);
}

// ──────────────────────────────────────────────
// 기술통계량 렌더링 (Phase 3.4)
// ──────────────────────────────────────────────
import { formatNumber } from '../utils/formatters.js';

function renderStatsTable() {
  const tbody = document.getElementById('stats-table-body');
  if (!tbody) return;

  const targetColumns = [
    { key: 'Y001_총공사비', name: '총공사비 (원)', unit: '' },
    { key: 'X11_연면적(M2)', name: '연면적 (㎡)', unit: '' },
    { key: 'X22_공사기간(일)', name: '공사기간 (일)', unit: '' },
    { key: 'X09_지상층수', name: '지상층수 (층)', unit: '' },
    { key: 'X08_지하층수', name: '지하층수 (층)', unit: '' }
  ];

  let html = '';

  targetColumns.forEach(col => {
    const vals = store.getNumericValues(col.key);
    if (vals.length === 0) return;

    const n = vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const sum = vals.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    
    // 표본 표준편차 (Sample Standard Deviation)
    const variance = vals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (n - 1);
    const std = Math.sqrt(variance);

    html += `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
        <td style="text-align: left; padding: var(--space-3) var(--space-2); color: var(--text-primary); font-weight: 500;">${col.name}</td>
        <td style="padding: var(--space-3) var(--space-2);">${formatNumber(n)}</td>
        <td style="padding: var(--space-3) var(--space-2);">${formatNumber(mean, 1)}</td>
        <td style="padding: var(--space-3) var(--space-2);">${formatNumber(std, 1)}</td>
        <td style="padding: var(--space-3) var(--space-2);">${formatNumber(min)}</td>
        <td style="padding: var(--space-3) var(--space-2);">${formatNumber(max)}</td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

// ──────────────────────────────────────────────
// 시계열 및 특수 차트 렌더링 (Phase 3.5)
// ──────────────────────────────────────────────

function renderTimeSeriesChart() {
  const yearGroups = {};
  store.processedData.forEach(d => {
    const y = d['X20_발주년'];
    const cost = d['Y001_총공사비'];
    if (y && cost > 0) {
      if (!yearGroups[y]) yearGroups[y] = [];
      yearGroups[y].push(cost);
    }
  });

  const sortedYears = Object.keys(yearGroups).sort((a,b) => Number(a) - Number(b));
  const avgCosts = sortedYears.map(y => {
    const arr = yearGroups[y];
    return arr.reduce((sum, v) => sum + v, 0) / arr.length;
  });

  const canvas = document.getElementById('chart-timeseries-cost');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: sortedYears.map(y => y + '년'),
      datasets: [{
        label: '평균 총공사비',
        data: avgCosts,
        borderColor: CHART_COLORS.warning,
        backgroundColor: CHART_COLORS.warning,
        borderWidth: 2,
        tension: 0.3,
        fill: false,
        pointBackgroundColor: CHART_COLORS.warning,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const val = ctx.raw;
              return ' 평균 공사비: ' + Math.round(val / 100000000).toLocaleString() + '억 원';
            }
          }
        },
        datalabels: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: {
            callback: function(val) { return Math.round(val / 100000000) + '억'; },
            font: { size: 10 },
            color: 'rgba(255,255,255,0.6)'
          }
        },
        x: { 
          grid: { display: false }, 
          ticks: { font: { size: 10 }, color: 'rgba(255,255,255,0.6)' } 
        }
      }
    }
  });
  chartInstances.push(chart);
}

function renderUnitCostHistogram() {
  const unitCosts = [];
  store.processedData.forEach(d => {
    const cost = d['Y001_총공사비'];
    const area = d['X11_연면적(M2)'];
    if (cost && area && area > 0) {
      unitCosts.push(cost / area);
    }
  });

  // 이상치가 너무 크면 히스토그램이 안 예쁠 수 있으므로 상위 1% 정도 자르기 (Winsorizing 비슷하게)
  if(unitCosts.length > 0) {
    unitCosts.sort((a,b) => a-b);
    const p99 = unitCosts[Math.floor(unitCosts.length * 0.99)];
    const filteredUnitCosts = unitCosts.filter(v => v <= p99);
    
    const histUnitCost = buildHistogramData(filteredUnitCosts, 15, false); 
    
    const chart = createHistogramChart(
      'chart-unitcost-hist', 
      '빈도', 
      histUnitCost.bins, 
      histUnitCost.counts, 
      CHART_COLORS.emerald
    );
    chartInstances.push(chart);
  }
}

