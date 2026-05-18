// ──────────────────────────────────────────────
// Phase 3: 개요 대시보드 (Overview)
// ──────────────────────────────────────────────
import store from '../modules/dataStore.js';
import { formatNumber, formatCurrency } from '../utils/formatters.js';
import { createComboChart } from '../utils/chartConfig.js';

let chartInstances = [];

export function renderOverview(container) {
  // 이전 차트 인스턴스 정리
  chartInstances.forEach(chart => chart.destroy());
  chartInstances = [];

  const data = store.processedData;
  if (!data || data.length === 0) {
    container.innerHTML = '<div class="page-content">데이터가 없습니다.</div>';
    return;
  }

  // KPI 계산
  const totalProjects = data.length;
  
  const totalCosts = store.getNumericValues('Y001_총공사비');
  const avgTotalCost = totalCosts.length > 0 
    ? totalCosts.reduce((a,b) => a+b, 0) / totalCosts.length 
    : 0;

  const areas = store.getNumericValues('X11_연면적(M2)');
  const avgArea = areas.length > 0 
    ? areas.reduce((a,b) => a+b, 0) / areas.length 
    : 0;

  const durations = store.getNumericValues('X22_공사기간(일)');
  const avgDuration = durations.length > 0
    ? durations.reduce((a,b) => a+b, 0) / durations.length
    : 0;

  // UI 구성
  container.innerHTML = `
    <div class="page-content fade-in">
      
      <!-- KPI 영역 -->
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); margin-bottom: var(--space-6);">
        
        <div class="card kpi-card">
          <div class="kpi-icon" style="background: rgba(99, 102, 241, 0.1); color: var(--accent-primary);">🏢</div>
          <div class="kpi-info">
            <div class="kpi-label">총 사업 수</div>
            <div class="kpi-value">${formatNumber(totalProjects)}<span class="kpi-unit">건</span></div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon" style="background: rgba(16, 185, 129, 0.1); color: var(--status-success);">💰</div>
          <div class="kpi-info">
            <div class="kpi-label">평균 총공사비</div>
            <div class="kpi-value">${formatCurrency(avgTotalCost)}</div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon" style="background: rgba(245, 158, 11, 0.1); color: var(--status-warning);">📐</div>
          <div class="kpi-info">
            <div class="kpi-label">평균 연면적</div>
            <div class="kpi-value">${formatNumber(avgArea)}<span class="kpi-unit">㎡</span></div>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-icon" style="background: rgba(139, 92, 246, 0.1); color: var(--accent-secondary);">⏳</div>
          <div class="kpi-info">
            <div class="kpi-label">평균 공사기간</div>
            <div class="kpi-value">${formatNumber(avgDuration)}<span class="kpi-unit">일</span></div>
          </div>
        </div>

      </div>

      <!-- 차트 영역 -->
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));">
        
        <!-- 차트 1: 시설구분별 분석 -->
        <div class="card">
          <h3 class="chart-title">시설구분별 사업 수 및 평균 공사비</h3>
          <div class="chart-container" style="position: relative; height: 320px; width: 100%;">
            <canvas id="chart-facility"></canvas>
          </div>
        </div>

        <!-- 차트 2: 용도구분별 분석 -->
        <div class="card">
          <h3 class="chart-title">용도구분별 사업 수 및 평균 공사비</h3>
          <div class="chart-container" style="position: relative; height: 320px; width: 100%;">
            <canvas id="chart-usage"></canvas>
          </div>
        </div>

      </div>
    </div>
  `;

  // 약간의 지연 후 차트 렌더링 (DOM이 완전히 마운트된 후)
  setTimeout(() => {
    renderFacilityChart();
    renderUsageChart();
  }, 50);
}

// ──────────────────────────────────────────────
// 데이터 집계 및 차트 렌더링 헬퍼
// ──────────────────────────────────────────────

function aggregateGroupData(catCol, numCol) {
  const groups = store.getGroupedValues(catCol, numCol);
  const labels = Object.keys(groups).sort((a,b) => groups[b].length - groups[a].length); // 빈도수 내림차순
  
  const counts = [];
  const averages = [];

  for (const label of labels) {
    const vals = groups[label];
    counts.push(vals.length);
    const avg = vals.reduce((a,b) => a+b, 0) / vals.length;
    averages.push(avg);
  }

  return { labels, counts, averages };
}

function renderFacilityChart() {
  const { labels, counts, averages } = aggregateGroupData('X01_시설구분', 'Y001_총공사비');
  
  // 데이터가 너무 많으면 Top 10만 표시
  const topN = 10;
  const tLabels = labels.slice(0, topN);
  const tCounts = counts.slice(0, topN);
  const tAverages = averages.slice(0, topN);

  const chart = createComboChart(
    'chart-facility',
    tLabels,
    tCounts,
    tAverages,
    '사업 수 (건)',
    '평균 공사비 (원)'
  );
  chartInstances.push(chart);
}

function renderUsageChart() {
  const { labels, counts, averages } = aggregateGroupData('X02_용도구분', 'Y001_총공사비');
  
  // 데이터가 너무 많으면 Top 10만 표시
  const topN = 10;
  const tLabels = labels.slice(0, topN);
  const tCounts = counts.slice(0, topN);
  const tAverages = averages.slice(0, topN);

  const chart = createComboChart(
    'chart-usage',
    tLabels,
    tCounts,
    tAverages,
    '사업 수 (건)',
    '평균 공사비 (원)'
  );
  chartInstances.push(chart);
}
