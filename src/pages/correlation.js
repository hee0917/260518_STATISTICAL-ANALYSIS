// ──────────────────────────────────────────────
// Phase 4: 통계 분석 모델링 - 상관관계 분석 (Correlation)
// ──────────────────────────────────────────────
import store from '../modules/dataStore.js';
import { sampleCorrelation } from 'simple-statistics';
import { jStat } from 'jstat';
import { Chart } from 'chart.js';
import { CHART_COLORS, createBoxPlot } from '../utils/chartConfig.js';

let chartInstances = [];
let activeBoxPlot = null;
let activeOutlierBoxPlot = null;

// 분석 대상 수치형 컬럼 정의
const CORR_COLUMNS = [
  { key: 'Y001_총공사비', label: '총공사비' },
  { key: 'X11_연면적(M2)', label: '연면적' },
  { key: 'X12_대지면적(M2)', label: '대지면적' },
  { key: 'X13_건축면적(M2)', label: '건축면적' },
  { key: 'X22_공사기간(일)', label: '공사기간' },
  { key: 'X09_지상층수', label: '지상층수' },
  { key: 'X08_지하층수', label: '지하층수' }
];

// 주요 범주형 변수 (종합 테이블용)
const ANOVA_MAJOR_CATS = [
  { key: 'X24_철거공사여부', label: '철거공사여부' },
  { key: 'X26_흙막이공사여부', label: '흙막이공사여부' },
  { key: 'X25_지반구분', label: '지반구분' },
  { key: 'X27_내진등급', label: '내진등급' },
  { key: 'X07_구조', label: '건축구조' },
  { key: 'X34_냉난방방식', label: '냉난방방식' }
];

export function renderCorrelation(container) {
  // 이전 차트 인스턴스 초기화
  chartInstances.forEach(chart => chart.destroy());
  chartInstances = [];
  if (activeBoxPlot) {
    activeBoxPlot.destroy();
    activeBoxPlot = null;
  }
  if (activeOutlierBoxPlot) {
    activeOutlierBoxPlot.destroy();
    activeOutlierBoxPlot = null;
  }

  const data = store.processedData;
  if (!data || data.length === 0) {
    container.innerHTML = '<div class="page-content">데이터가 없습니다.</div>';
    return;
  }

  // 1. 상관계수 매트릭스 계산
  const matrix = calculateCorrelationMatrix(data, CORR_COLUMNS.map(c => c.key));

  // 2. 총공사비 기준 상관관계 Top N 추출
  const costCorrelations = CORR_COLUMNS.map((col, i) => {
    return {
      label: col.label,
      value: matrix[0][i] // 첫 번째 열(총공사비) 기준
    };
  }).filter(item => item.label !== '총공사비' && !isNaN(item.value)); // 자기 자신 및 NaN 제외

  // 절대값 기준으로 정렬
  costCorrelations.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

  // 3. 주요 범주형 변수 일괄 검정 (Summary Table 용)
  const summaryHTML = buildAnovaSummaryTable(data, ANOVA_MAJOR_CATS);

  container.innerHTML = `
    <div class="page-content fade-in">
      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">피어슨 상관계수 분석 (Pearson Correlation)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">변수 간의 선형 관계 강도와 방향을 나타냅니다. (+1에 가까울수록 강한 양의 상관, -1에 가까울수록 강한 음의 상관)</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 2fr 1fr; align-items: start;">
        <!-- 히트맵 영역 -->
        <div class="card" style="overflow-x: auto;">
          <h3 class="chart-title">상관관계 히트맵 (Heatmap)</h3>
          ${buildHeatmapHTML(matrix, CORR_COLUMNS)}
          
          <div style="margin-top: 16px; display: flex; justify-content: flex-end; align-items: center; font-size: 0.8rem; color: var(--text-secondary);">
            <span style="margin-right: 8px;">-1 (음의 상관)</span>
            <div style="width: 100px; height: 12px; background: linear-gradient(to right, rgba(244, 63, 94, 1), rgba(244, 63, 94, 0.1), rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 1)); border-radius: 6px;"></div>
            <span style="margin-left: 8px;">+1 (양의 상관)</span>
          </div>
        </div>

        <!-- Top N 바 차트 영역 -->
        <div class="card">
          <h3 class="chart-title">총공사비 주요 영향 변수</h3>
          <div class="chart-container" style="height: 350px;">
            <canvas id="chart-corr-top"></canvas>
          </div>
        </div>
      </div>

      <!-- ANOVA 섹션 -->
      <div class="header-section" style="margin-top: var(--space-6); margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">범주형 변수 영향도 분석 (One-Way ANOVA)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">범주형 변수의 그룹 간 총공사비 평균 차이가 통계적으로 유의미한지 검증합니다. (유의수준 p < 0.05 기준)</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 2fr 1fr; align-items: start;">
        
        <!-- 인터랙티브 ANOVA 시각화 -->
        <div class="card">
          <div class="flex justify-between items-center" style="margin-bottom: var(--space-4); border-bottom: 1px solid var(--border-subtle); padding-bottom: var(--space-2);">
            <h3 class="chart-title" style="margin-bottom: 0; border: none; padding: 0;">그룹별 총공사비 시각화 및 검정 결과</h3>
            <select id="anova-selector" class="form-select" style="width: 200px; padding: 6px 12px; font-size: 0.9rem;">
              <option value="X01_시설구분">시설구분</option>
              <option value="X02_용도구분">용도구분</option>
              <option value="X03_시설물유형">시설물유형</option>
              <option value="X04_신증축구분">신증축구분</option>
              <option value="X07_구조">건축구조</option>
              <option value="X23_지역구분">지역구분</option>
            </select>
          </div>
          
          <div id="anova-result-badge" style="margin-bottom: var(--space-4);">
            <!-- 통계량 뱃지가 동적으로 렌더링됩니다 -->
          </div>

          <div class="chart-container" style="position: relative; height: 350px; width: 100%;">
            <canvas id="chart-anova-boxplot"></canvas>
          </div>
        </div>

        <!-- 주요 변수 일괄 검정 결과 -->
        <div class="card">
          <h3 class="chart-title">주요 특성별 영향도 종합 (Summary)</h3>
          ${summaryHTML}
        </div>

      </div>

      <!-- 이상치 진단 섹션 -->
      <hr style="border: none; border-top: 1px solid var(--border-subtle); margin: var(--space-5) 0;">
      
      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">이상치 진단 및 Winsorizing (Outlier Diagnosis)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">연속형 변수의 이상치를 IQR(Interquartile Range) 방식으로 탐지하고 극단값을 상/하한선으로 대체(Winsorizing)한 결과를 확인합니다.</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 1.2fr 1fr; align-items: start;">
        <!-- 이상치 로그 테이블 -->
        <div class="card">
          <div class="flex justify-between items-center" style="margin-bottom: var(--space-3);">
            <h3 class="chart-title" style="margin: 0; border: none; padding: 0;">이상치 처리 로그 (Winsorized Data)</h3>
            <span style="font-size: 0.8rem; background: rgba(244,63,94,0.15); color: var(--chart-rose); padding: 4px 10px; border-radius: 12px; font-weight: 600;">총 ${store.preprocessLog?.outlierLog?.length || 0}건 처리됨</span>
          </div>
          <div style="max-height: 350px; overflow-y: auto; border: 1px solid var(--border-subtle); border-radius: 6px;">
            <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
              <thead style="position: sticky; top: 0; background: var(--bg-card); box-shadow: 0 1px 0 var(--border-subtle);">
                <tr style="color: var(--text-secondary);">
                  <th style="padding: 10px 8px;">사업명</th>
                  <th style="padding: 10px 8px;">변수명</th>
                  <th style="padding: 10px 8px;">원본값</th>
                  <th style="padding: 10px 8px;">대체값</th>
                  <th style="padding: 10px 8px;">사유</th>
                </tr>
              </thead>
              <tbody>
                ${buildOutlierLogRows(store.preprocessLog?.outlierLog || [])}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 변수별 이상치 Box Plot -->
        <div class="card">
          <div class="flex justify-between items-center" style="margin-bottom: var(--space-3);">
            <h3 class="chart-title" style="margin: 0; border: none; padding: 0;">Winsorizing 전/후 분포 (Box Plot)</h3>
            <select id="outlier-var-select" class="form-select" style="width: 180px; padding: 6px 12px; font-size: 0.9rem;">
              ${buildOutlierVarOptions(store.preprocessLog?.outlierBounds)}
            </select>
          </div>
          <div class="chart-container" style="position: relative; height: 300px; width: 100%;">
            <canvas id="chart-outlier-boxplot"></canvas>
          </div>
        </div>
      </div>

    </div>
  `;

  // 차트 렌더링은 DOM이 적용된 직후(setTimeout) 실행
  setTimeout(() => {
    renderTopCorrelationChart(costCorrelations);
    initAnovaInteraction(data);
    initOutlierBoxplot();
  }, 50);
}

/**
 * N x N 상관 매트릭스 계산 로직
 */
function calculateCorrelationMatrix(data, keys) {
  const n = keys.length;
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else {
        const pair = getPairedValues(data, keys[i], keys[j]);
        if (pair.x.length > 1) {
          const r = sampleCorrelation(pair.x, pair.y);
          matrix[i][j] = r;
          matrix[j][i] = r; // 대칭
        }
      }
    }
  }
  return matrix;
}

/**
 * 결측치가 없는 두 변수의 쌍 추출 헬퍼
 */
function getPairedValues(data, colX, colY) {
  const x = [];
  const y = [];
  for (const row of data) {
    const vx = row[colX];
    const vy = row[colY];
    if (vx != null && vy != null && typeof vx === 'number' && typeof vy === 'number') {
      x.push(vx);
      y.push(vy);
    }
  }
  return { x, y };
}

/**
 * CSS 기반 HTML 테이블 히트맵 렌더링 헬퍼
 */
function buildHeatmapHTML(matrix, columns) {
  let html = '<table style="width: 100%; border-collapse: separate; border-spacing: 4px; text-align: center; font-size: 0.85rem;">';
  
  // 헤더
  html += '<thead><tr><th style="padding: 8px; color: var(--text-secondary);"></th>';
  for (const col of columns) {
    html += `<th style="padding: 8px; color: var(--text-secondary); font-weight: 500;">${col.label}</th>`;
  }
  html += '</tr></thead><tbody>';

  // 본문 셀
  for (let i = 0; i < matrix.length; i++) {
    html += `<tr><td style="padding: 8px; color: var(--text-secondary); font-weight: 500; text-align: right; padding-right: 12px;">${columns[i].label}</td>`;
    for (let j = 0; j < matrix[i].length; j++) {
      const val = matrix[i][j];
      const isValNaN = isNaN(val);
      const absVal = isValNaN ? 0 : Math.abs(val);
      
      // 색상 결정: 음수는 Rose 계열(244, 63, 94), 양수는 Emerald 계열(16, 185, 129)
      const r = val >= 0 || isValNaN ? 16 : 244;
      const g = val >= 0 || isValNaN ? 185 : 63;
      const b = val >= 0 || isValNaN ? 129 : 94;
      
      // 투명도는 최소 0.05부터 시작하여 절대값에 비례하도록 매핑
      const alpha = isValNaN ? 0 : Math.max(0.05, absVal * 0.9 + 0.1); 
      const bgColor = `rgba(${r}, ${g}, ${b}, ${alpha})`;
      const textColor = absVal > 0.5 ? '#ffffff' : 'var(--text-primary)';
      const displayVal = isValNaN ? '-' : val.toFixed(2);
      const titleText = isValNaN ? '분산이 0이므로 상관계수를 계산할 수 없습니다.' : `${columns[i].label} vs ${columns[j].label}: ${val.toFixed(3)}`;

      html += `<td style="padding: 12px 8px; background-color: ${bgColor}; color: ${textColor}; border-radius: 6px; font-variant-numeric: tabular-nums;" title="${titleText}">${displayVal}</td>`;
    }
    html += '</tr>';
  }

  html += '</tbody></table>';
  return html;
}

/**
 * Top N 상관관계 바 차트 렌더링
 */
function renderTopCorrelationChart(corrData) {
  const canvas = document.getElementById('chart-corr-top');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const labels = corrData.map(d => d.label);
  const values = corrData.map(d => d.value);

  // 양/음수에 따라 막대 색상 다르게 표시
  const backgroundColors = values.map(v => 
    v >= 0 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(244, 63, 94, 0.7)'
  );
  const borderColors = values.map(v => 
    v >= 0 ? 'rgb(16, 185, 129)' : 'rgb(244, 63, 94)'
  );

  const chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: '상관계수 (r)',
        data: values,
        backgroundColor: backgroundColors,
        borderColor: borderColors,
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y', // 가로형 바 차트
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        datalabels: {
          color: 'rgba(255,255,255,0.8)',
          anchor: 'end',
          align: 'end',
          formatter: (val) => val.toFixed(2),
          font: { size: 10 }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ' 상관계수: ' + ctx.raw.toFixed(3)
          }
        }
      },
      scales: {
        x: {
          min: -1,
          max: 1,
          grid: { color: 'rgba(255,255,255,0.1)' },
          ticks: { color: 'rgba(255,255,255,0.6)' }
        },
        y: {
          grid: { display: false },
          ticks: { color: 'var(--text-secondary)' }
        }
      }
    }
  });

  chartInstances.push(chart);
}

// ──────────────────────────────────────────────
// ANOVA 분산분석 로직 (Phase 4.2)
// ──────────────────────────────────────────────

function buildAnovaSummaryTable(data, categories) {
  let html = `
    <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
      <thead>
        <tr style="border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
          <th style="padding: 12px 8px;">분석 대상 변수</th>
          <th style="padding: 12px 8px;">F-통계량</th>
          <th style="padding: 12px 8px;">p-value</th>
          <th style="padding: 12px 8px;">유의성 (p < 0.05)</th>
        </tr>
      </thead>
      <tbody>
  `;

  categories.forEach(cat => {
    const groups = store.getGroupedValues(cat.key, 'Y001_총공사비');
    // 분산을 계산하기 위해 데이터가 2개 이상인 유효한 그룹만 필터링
    const validGroups = Object.values(groups).filter(arr => arr.length > 1);
    
    if (validGroups.length > 1) {
      const fScore = jStat.anovafscore(...validGroups);
      const pValue = jStat.anovaftest(...validGroups);
      const isSignificant = pValue < 0.05;
      
      html += `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
          <td style="padding: 12px 8px; color: var(--text-primary); font-weight: 500;">${cat.label}</td>
          <td style="padding: 12px 8px;">${fScore.toFixed(2)}</td>
          <td style="padding: 12px 8px; color: ${isSignificant ? 'var(--chart-emerald)' : 'var(--text-secondary)'}; font-weight: ${isSignificant ? '600' : '400'};">${pValue < 0.001 ? '< 0.001' : pValue.toFixed(3)}</td>
          <td style="padding: 12px 8px;">
            ${isSignificant ? '<span style="background: rgba(16, 185, 129, 0.15); color: var(--chart-emerald); padding: 2px 8px; border-radius: 12px; font-size: 0.8rem;">유의함</span>' : '<span style="background: rgba(255, 255, 255, 0.1); color: var(--text-secondary); padding: 2px 8px; border-radius: 12px; font-size: 0.8rem;">유의하지 않음</span>'}
          </td>
        </tr>
      `;
    }
  });

  html += '</tbody></table>';
  return html;
}

function initAnovaInteraction(data) {
  const selector = document.getElementById('anova-selector');
  if (!selector) return;

  renderAnovaBoxplot(selector.value);

  selector.addEventListener('change', (e) => {
    renderAnovaBoxplot(e.target.value);
  });
}

function renderAnovaBoxplot(catCol) {
  if (activeBoxPlot) {
    activeBoxPlot.destroy();
    activeBoxPlot = null;
  }

  const groups = store.getGroupedValues(catCol, 'Y001_총공사비');
  const validLabels = [];
  const validData = [];

  for (const [label, arr] of Object.entries(groups)) {
    if (arr.length > 1) { // 분산을 계산하려면 2개 이상 필요
      validLabels.push(label);
      validData.push(arr);
    }
  }

  // F, p 계산
  const badgeContainer = document.getElementById('anova-result-badge');
  if (validData.length > 1) {
    const fScore = jStat.anovafscore(...validData);
    const pValue = jStat.anovaftest(...validData);
    const isSignificant = pValue < 0.05;

    badgeContainer.innerHTML = `
      <div style="display: flex; gap: 12px; align-items: center; background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px; border-left: 4px solid ${isSignificant ? 'var(--chart-emerald)' : 'var(--text-secondary)'};">
        <div>
          <span style="color: var(--text-secondary); font-size: 0.85rem;">F-Statistic</span>
          <div style="font-size: 1.1rem; font-weight: 600; color: var(--text-primary);">${fScore.toFixed(2)}</div>
        </div>
        <div style="width: 1px; height: 30px; background: var(--border-subtle);"></div>
        <div>
          <span style="color: var(--text-secondary); font-size: 0.85rem;">p-value</span>
          <div style="font-size: 1.1rem; font-weight: 600; color: ${isSignificant ? 'var(--chart-emerald)' : 'var(--text-primary)'};">${pValue < 0.001 ? '< 0.001' : pValue.toFixed(4)}</div>
        </div>
        <div style="margin-left: auto;">
          <span style="background: ${isSignificant ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.1)'}; color: ${isSignificant ? 'var(--chart-emerald)' : 'var(--text-secondary)'}; padding: 4px 12px; border-radius: 4px; font-size: 0.9rem; font-weight: 500;">
            ${isSignificant ? '통계적으로 유의미한 평균 차이 존재' : '평균 차이가 통계적으로 유의하지 않음'}
          </span>
        </div>
      </div>
    `;
  } else {
    badgeContainer.innerHTML = '<div style="color: var(--text-secondary); padding: 12px;">비교할 수 있는 충분한 그룹 데이터가 없습니다.</div>';
  }

  // 데이터 건수가 많은 순으로 정렬 (Top 10개만 시각화)
  const sortedIndices = validLabels.map((_, i) => i).sort((a, b) => validData[b].length - validData[a].length).slice(0, 10);
  const chartLabels = sortedIndices.map(i => validLabels[i]);
  const chartData = sortedIndices.map(i => validData[i]);

  activeBoxPlot = createBoxPlot(
    'chart-anova-boxplot',
    chartLabels,
    chartData,
    '총공사비 (원)',
    true // format Y as 억
  );
}

// ──────────────────────────────────────────────
// 이상치 진단 패널 로직 (Phase 4.5)
// ──────────────────────────────────────────────

function buildOutlierLogRows(log) {
  if (!log || log.length === 0) {
    return '<tr><td colspan="5" style="text-align:center; padding: 20px; color: var(--text-secondary);">처리된 이상치가 없습니다.</td></tr>';
  }
  const formatNum = (num) => new Intl.NumberFormat('ko-KR').format(num);
  return log.map(l => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 10px 8px; color: var(--text-primary); max-width: 130px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${l.projectName}">${l.projectName}</td>
      <td style="padding: 10px 8px;">${l.col}</td>
      <td style="padding: 10px 8px; color: var(--chart-rose); text-decoration: line-through;">${formatNum(Math.round(l.originalValue))}</td>
      <td style="padding: 10px 8px; color: var(--chart-emerald); font-weight: 500;">${formatNum(Math.round(l.newValue))}</td>
      <td style="padding: 10px 8px; font-size: 0.8rem; color: var(--text-secondary);">${l.type === 'outlier_upper' ? '상한치(Q3+1.5IQR) 초과' : '하한치(Q1-1.5IQR) 미달'}</td>
    </tr>
  `).join('');
}

function buildOutlierVarOptions(bounds) {
  if (!bounds) return '<option value="">데이터 없음</option>';
  // 이상치가 실제로 발생한 변수만 옵션으로 제공
  const cols = Object.keys(bounds).filter(k => bounds[k].outlierCount > 0);
  if (cols.length === 0) return '<option value="">이상치 발생 변수 없음</option>';
  return cols.map(c => `<option value="${c}">${c}</option>`).join('');
}

function initOutlierBoxplot() {
  const select = document.getElementById('outlier-var-select');
  if (!select) return;

  const updatePlot = () => {
    const col = select.value;
    if (!col) return;
    
    // 원본 분포 vs Winsorized 분포
    const rawArr = store.getNumericValues(col, store.rawData);
    const procArr = store.getNumericValues(col, store.processedData);

    if (activeOutlierBoxPlot) {
      activeOutlierBoxPlot.destroy();
      activeOutlierBoxPlot = null;
    }
    
    const isCost = col === 'Y001_총공사비';
    
    activeOutlierBoxPlot = createBoxPlot(
      'chart-outlier-boxplot',
      ['원본 데이터 (Raw)', 'Winsorized Data'],
      [rawArr, procArr],
      col,
      isCost
    );
  };

  select.addEventListener('change', updatePlot);
  
  // 최초 렌더링
  if (select.options.length > 0 && select.value) {
    updatePlot();
  }
}

