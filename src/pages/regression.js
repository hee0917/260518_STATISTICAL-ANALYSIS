import store from '../modules/dataStore.js';
import { linearRegression, linearRegressionLine, rSquared } from 'simple-statistics';
import MLR from 'ml-regression-multivariate-linear';
import { Chart } from 'chart.js';
import { CHART_COLORS } from '../utils/chartConfig.js';

let chartInstances = [];

const INDEPENDENT_VARS = [
  { key: 'X11_연면적(M2)', label: '연면적 (㎡)' },
  { key: 'X12_대지면적(M2)', label: '대지면적 (㎡)' },
  { key: 'X13_건축면적(M2)', label: '건축면적 (㎡)' },
  { key: 'X22_공사기간(일)', label: '공사기간 (일)' },
  { key: 'X09_지상층수', label: '지상층수 (층)' }
];

export function renderRegression(container) {
  chartInstances.forEach(c => c.destroy());
  chartInstances = [];

  const data = store.processedData;
  if (!data || data.length === 0) {
    container.innerHTML = '<div class="page-content">데이터가 없습니다.</div>';
    return;
  }

  // 용도구분 카테고리 추출
  const usages = [...new Set(data.map(d => d['X02_용도구분']).filter(Boolean))].sort();
  const usageOptions = `<option value="ALL">전체 용도 통합 모델</option>` + 
    usages.map(u => `<option value="${u}">${u}</option>`).join('');

  const varOptions = INDEPENDENT_VARS.map(v => `<option value="${v.key}">${v.label}</option>`).join('');

  container.innerHTML = `
    <div class="page-content fade-in">
      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">단순 선형 회귀분석 (Simple Linear Regression)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">단일 독립변수(X)가 총공사비(Y)를 어떻게 설명하는지 수학적 모델로 구축하고 실시간으로 예측합니다.</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 2fr 1fr; align-items: start;">
        
        <!-- 왼쪽 컬럼: 플롯 영역 -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          <!-- 회귀선 Scatter Plot -->
          <div class="card">
            <h3 class="chart-title">회귀선 적합도 (Scatter Plot with Regression Line)</h3>
            <div class="chart-container" style="height: 380px;">
              <canvas id="chart-regression-scatter"></canvas>
            </div>
          </div>
          
          <!-- 잔차(Residual) Plot -->
          <div class="card">
            <h3 class="chart-title">잔차 분포 (Residual Plot)</h3>
            <div class="chart-container" style="height: 250px;">
              <canvas id="chart-regression-residual"></canvas>
            </div>
          </div>
        </div>

        <!-- 오른쪽 컬럼: 컨트롤 패널 & 예측기 -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          
          <!-- 모델 설정 컨트롤 -->
          <div class="card">
            <h3 class="chart-title" style="margin-bottom: var(--space-3);">모델 설정 (Model Config)</h3>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div>
                <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">분석 대상 변수 (X)</label>
                <select id="reg-var-select" class="form-select" style="width: 100%; padding: 8px;">
                  ${varOptions}
                </select>
              </div>
              <div>
                <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">용도 필터 (Local Model)</label>
                <select id="reg-usage-select" class="form-select" style="width: 100%; padding: 8px;">
                  ${usageOptions}
                </select>
              </div>
            </div>
          </div>

          <!-- 모델 성능 지표 -->
          <div class="card" style="background: rgba(255,255,255,0.02);">
            <h3 class="chart-title" style="margin-bottom: var(--space-3);">모델 적합도 (Metrics)</h3>
            <div id="reg-equation" style="font-size: 1.1rem; font-weight: 600; color: var(--chart-emerald); font-variant-numeric: tabular-nums; margin-bottom: 16px; word-break: break-all;">
              Y = aX + b
            </div>
            
            <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 12px;">
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">결정계수 (R²)</div>
                <div id="reg-r2" style="font-size: 1.2rem; font-weight: 600; color: var(--text-primary);">-</div>
              </div>
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">학습 데이터 수</div>
                <div id="reg-n" style="font-size: 1.2rem; font-weight: 600; color: var(--text-primary);">-</div>
              </div>
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px; grid-column: span 2;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">평균절대오차 (MAE)</div>
                <div id="reg-mae" style="font-size: 1.1rem; font-weight: 600; color: var(--chart-rose);">-</div>
              </div>
            </div>
          </div>

          <!-- 실시간 예측기 -->
          <div class="card" style="border: 1px solid rgba(16, 185, 129, 0.3);">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-subtle); padding-bottom: 12px; margin-bottom: 16px;">
              <h3 class="chart-title" style="margin: 0; padding: 0; border: none;">AI 공사비 예측기</h3>
              <span style="font-size: 0.75rem; background: rgba(16,185,129,0.2); color: var(--chart-emerald); padding: 2px 6px; border-radius: 4px;">Live</span>
            </div>
            
            <div style="margin-bottom: 16px;">
              <label id="pred-input-label" style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 6px;">입력값</label>
              <input type="number" id="pred-input" class="form-input" style="width: 100%; padding: 10px; font-size: 1rem; border-radius: 6px; border: 1px solid var(--border-subtle); background: rgba(0,0,0,0.2); color: white;" placeholder="값을 입력하세요...">
            </div>
            
            <div style="background: rgba(16, 185, 129, 0.05); padding: 16px; border-radius: 8px; text-align: center;">
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">예상 총공사비</div>
              <div id="pred-result" style="font-size: 1.6rem; font-weight: 700; color: var(--chart-emerald);">입력 대기 중</div>
              <div id="pred-range" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px;">-</div>
            </div>
          </div>

        </div>
      </div>

      <hr style="border: none; border-top: 1px solid var(--border-subtle); margin: var(--space-5) 0;">

      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">다중 선형 회귀분석 (Multiple Linear Regression)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">복수의 독립변수(X₁, X₂, ...)를 동시에 고려하여 총공사비(Y) 예측 모델을 고도화하고 변수 간의 다중공선성(VIF)을 진단합니다.</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 2fr 1fr; align-items: start;">
        
        <!-- 왼쪽 컬럼: VIF 및 성능 -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          <!-- VIF 경고 패널 -->
          <div class="card">
            <h3 class="chart-title">독립변수 선택 및 다중공선성(VIF) 진단</h3>
            <div id="mlr-checkbox-group" style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
               <!-- checkboxes generated here -->
            </div>
            <div id="vif-results" style="display: flex; flex-direction: column; gap: 8px;">
               <!-- VIF badges generated here -->
            </div>
          </div>
          
          <!-- 모델 적합도 비교 플롯 (Actual vs Predicted) -->
          <div class="card">
            <h3 class="chart-title">예측값 vs 실제값 (Actual vs Predicted)</h3>
            <div class="chart-container" style="height: 300px;">
              <canvas id="chart-mlr-scatter"></canvas>
            </div>
          </div>
        </div>

        <!-- 오른쪽 컬럼: 성능 지표 & 예측기 -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          <!-- 모델 성능 지표 -->
          <div class="card" style="background: rgba(255,255,255,0.02);">
            <h3 class="chart-title" style="margin-bottom: var(--space-3);">다중 회귀 모델 적합도</h3>
            
            <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">결정계수 (R²)</div>
                <div id="mlr-r2" style="font-size: 1.2rem; font-weight: 600; color: var(--text-primary);">-</div>
              </div>
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">수정된 R² (Adj-R²)</div>
                <div id="mlr-adj-r2" style="font-size: 1.2rem; font-weight: 600; color: var(--text-primary);">-</div>
              </div>
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">RMSE</div>
                <div id="mlr-rmse" style="font-size: 1.1rem; font-weight: 600; color: var(--chart-rose);">-</div>
              </div>
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px;">
                <div style="font-size: 0.8rem; color: var(--text-secondary);">MAE</div>
                <div id="mlr-mae" style="font-size: 1.1rem; font-weight: 600; color: var(--chart-rose);">-</div>
              </div>
            </div>
          </div>

          <!-- 실시간 다중 예측기 -->
          <div class="card" style="border: 1px solid rgba(56, 189, 248, 0.3);">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-subtle); padding-bottom: 12px; margin-bottom: 16px;">
              <h3 class="chart-title" style="margin: 0; padding: 0; border: none;">다변수 AI 공사비 예측기</h3>
              <span style="font-size: 0.75rem; background: rgba(56, 189, 248, 0.2); color: var(--chart-sky); padding: 2px 6px; border-radius: 4px;">Live</span>
            </div>
            
            <div id="mlr-pred-inputs" style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;">
               <!-- input fields generated here -->
            </div>
            
            <div style="background: rgba(56, 189, 248, 0.05); padding: 16px; border-radius: 8px; text-align: center;">
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">예상 총공사비</div>
              <div id="mlr-pred-result" style="font-size: 1.6rem; font-weight: 700; color: var(--chart-sky);">변수 선택 대기 중</div>
              <div id="mlr-pred-range" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px;">-</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  `;

  setTimeout(() => {
    initRegressionInteraction(data);
    initMLRInteraction(data);
  }, 50);
}

function initRegressionInteraction(data) {
  const varSelect = document.getElementById('reg-var-select');
  const usageSelect = document.getElementById('reg-usage-select');
  const predInput = document.getElementById('pred-input');
  
  let currentModel = null; // { lineFn, a, b, rmse }

  const updateModel = () => {
    const xKey = varSelect.value;
    const usage = usageSelect.value;
    const xLabel = varSelect.options[varSelect.selectedIndex].text;
    
    // UI 업데이트
    document.getElementById('pred-input-label').textContent = `${xLabel} 입력`;
    
    // 데이터 필터링
    let filteredData = data;
    if (usage !== 'ALL') {
      filteredData = data.filter(d => d['X02_용도구분'] === usage);
    }
    
    // 회귀분석용 데이터 추출 ([x, y] 쌍)
    const points = [];
    filteredData.forEach(d => {
      const vx = Number(d[xKey]);
      const vy = Number(d['Y001_총공사비']);
      if (!isNaN(vx) && !isNaN(vy)) {
        points.push([vx, vy]);
      }
    });

    if (points.length < 2) {
      document.getElementById('reg-equation').textContent = '데이터 부족';
      resetMetrics();
      clearCharts();
      currentModel = null;
      updatePrediction();
      return;
    }

    // 모델 훈련
    const model = linearRegression(points);
    const lineFn = linearRegressionLine(model);
    const r2 = rSquared(points, lineFn);
    
    // 오차 산출
    let sse = 0;
    let sae = 0;
    points.forEach(p => {
      const yHat = lineFn(p[0]);
      const err = p[1] - yHat;
      sse += err * err;
      sae += Math.abs(err);
    });
    const rmse = Math.sqrt(sse / points.length);
    const mae = sae / points.length;

    currentModel = {
      lineFn,
      a: model.m,
      b: model.b,
      rmse,
      xLabel
    };

    // UI 지표 업데이트
    const formatNumber = (num) => new Intl.NumberFormat('ko-KR').format(num);
    const formatBillion = (num) => (num / 100000000).toFixed(1) + '억';

    document.getElementById('reg-equation').textContent = `Y = ${model.m.toFixed(2)}X ${model.b >= 0 ? '+' : ''} ${formatNumber(Math.round(model.b))}`;
    document.getElementById('reg-r2').textContent = r2.toFixed(3);
    document.getElementById('reg-n').textContent = `${points.length}건`;
    document.getElementById('reg-mae').textContent = `± ${formatBillion(mae)}원`;

    // 차트 업데이트
    renderRegressionCharts(points, model.m, model.b, lineFn, xLabel);
    
    // 예측기 업데이트
    updatePrediction();
  };

  const updatePrediction = () => {
    const val = Number(predInput.value);
    const resultEl = document.getElementById('pred-result');
    const rangeEl = document.getElementById('pred-range');
    
    if (!currentModel || !predInput.value || isNaN(val)) {
      resultEl.textContent = '입력 대기 중';
      resultEl.style.color = 'var(--text-secondary)';
      rangeEl.textContent = '-';
      return;
    }

    const predicted = currentModel.lineFn(val);
    const formatBillion = (num) => (num / 100000000).toFixed(1) + '억원';
    
    // 예측값이 0 이하면 처리
    if (predicted <= 0) {
      resultEl.textContent = '예측 불가 (0원 이하)';
      resultEl.style.color = 'var(--chart-rose)';
      rangeEl.textContent = '입력값을 확인해주세요.';
      return;
    }

    resultEl.textContent = formatBillion(predicted);
    resultEl.style.color = 'var(--chart-emerald)';
    rangeEl.textContent = `오차범위: ± ${formatBillion(currentModel.rmse)}`;
  };

  // 이벤트 바인딩
  varSelect.addEventListener('change', updateModel);
  usageSelect.addEventListener('change', updateModel);
  predInput.addEventListener('input', updatePrediction);

  // 초기 실행
  updateModel();
}

function resetMetrics() {
  document.getElementById('reg-r2').textContent = '-';
  document.getElementById('reg-n').textContent = '-';
  document.getElementById('reg-mae').textContent = '-';
}

function clearCharts() {
  chartInstances.forEach(c => c.destroy());
  chartInstances = [];
}

function renderRegressionCharts(points, m, b, lineFn, xLabel) {
  clearCharts();
  
  // 1. x값 정렬 및 추세선 생성을 위한 min, max 추출
  points.sort((a, b) => a[0] - b[0]);
  const xMin = points[0][0];
  const xMax = points[points.length - 1][0];

  const scatterData = points.map(p => ({ x: p[0], y: p[1] }));
  const lineData = [
    { x: xMin, y: lineFn(xMin) },
    { x: xMax, y: lineFn(xMax) }
  ];

  const residualData = points.map(p => {
    const yHat = lineFn(p[0]);
    return { x: p[0], y: p[1] - yHat };
  });

  const formatBillion = (val) => (val / 100000000).toFixed(0) + '억';

  // 회귀선 차트 렌더링
  const ctxScatter = document.getElementById('chart-regression-scatter');
  if (ctxScatter) {
    const chart1 = new Chart(ctxScatter, {
      type: 'scatter',
      data: {
        datasets: [
          {
            type: 'line',
            label: '회귀선 (Regression Line)',
            data: lineData,
            borderColor: CHART_COLORS.emerald,
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            order: 1
          },
          {
            type: 'scatter',
            label: '실제 공사비',
            data: scatterData,
            backgroundColor: 'rgba(56, 189, 248, 0.6)',
            borderColor: 'rgba(56, 189, 248, 1)',
            borderWidth: 1,
            pointRadius: 4,
            pointHoverRadius: 6,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: '#94a3b8' } },
          tooltip: {
            callbacks: {
              label: (ctx) => `X: ${ctx.parsed.x.toLocaleString()}, Y: ${formatBillion(ctx.parsed.y * 100000000)}`
            }
          },
          datalabels: { display: false }
        },
        scales: {
          x: {
            title: { display: true, text: xLabel, color: '#94a3b8' },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            title: { display: true, text: '총공사비 (원)', color: '#94a3b8' },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: {
              color: '#94a3b8',
              callback: formatBillion
            }
          }
        }
      }
    });
    chartInstances.push(chart1);
  }

  // 잔차 플롯 렌더링
  const ctxResidual = document.getElementById('chart-regression-residual');
  if (ctxResidual) {
    const chart2 = new Chart(ctxResidual, {
      type: 'scatter',
      data: {
        datasets: [
          {
            type: 'line',
            label: '제로 기준선 (Zero Line)',
            data: [{x: xMin, y: 0}, {x: xMax, y: 0}],
            borderColor: 'rgba(255, 255, 255, 0.3)',
            borderWidth: 1,
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false,
            order: 1
          },
          {
            type: 'scatter',
            label: '잔차 (Residual = Actual - Predicted)',
            data: residualData,
            backgroundColor: 'rgba(244, 63, 94, 0.6)', // Rose
            borderColor: 'rgba(244, 63, 94, 1)',
            borderWidth: 1,
            pointRadius: 3,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: '#94a3b8' } },
          tooltip: {
            callbacks: {
              label: (ctx) => `X: ${ctx.parsed.x.toLocaleString()}, 잔차: ${formatBillion(ctx.parsed.y * 100000000)}`
            }
          },
          datalabels: { display: false }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            title: { display: true, text: '오차 (원)', color: '#94a3b8' },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: {
              color: '#94a3b8',
              callback: formatBillion
            }
          }
        }
      }
    });
    chartInstances.push(chart2);
  }
}

function initMLRInteraction(data) {
  const checkboxContainer = document.getElementById('mlr-checkbox-group');
  const vifContainer = document.getElementById('vif-results');
  const inputsContainer = document.getElementById('mlr-pred-inputs');
  
  let currentMLRModel = null;
  let activeKeys = [];

  // 1. 체크박스 렌더링
  INDEPENDENT_VARS.forEach((v, i) => {
    const isChecked = i === 0 || i === 2; // 연면적, 건축면적 기본 선택하여 다중공선성 시연
    checkboxContainer.innerHTML += `
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; background: rgba(0,0,0,0.2); padding: 6px 12px; border-radius: 20px; font-size: 0.9rem; border: 1px solid var(--border-subtle);">
        <input type="checkbox" class="mlr-var-cb" value="${v.key}" ${isChecked ? 'checked' : ''} style="accent-color: var(--chart-sky);">
        ${v.label}
      </label>
    `;
  });

  const updateMLRModel = () => {
    const checkboxes = document.querySelectorAll('.mlr-var-cb:checked');
    activeKeys = Array.from(checkboxes).map(cb => cb.value);

    if (activeKeys.length === 0) {
      currentMLRModel = null;
      vifContainer.innerHTML = '<div style="color: var(--text-secondary); padding: 12px;">변수를 하나 이상 선택해주세요.</div>';
      inputsContainer.innerHTML = '';
      resetMLRMetrics();
      updateMLRPrediction();
      return;
    }

    // 데이터 필터링 (결측치 없는 row만)
    const pointsX = [];
    const pointsY = [];
    data.forEach(d => {
      let isValid = true;
      const xRow = [];
      for (const key of activeKeys) {
        const val = Number(d[key]);
        if (isNaN(val)) { isValid = false; break; }
        xRow.push(val);
      }
      const vy = Number(d['Y001_총공사비']);
      if (isNaN(vy)) isValid = false;

      if (isValid) {
        pointsX.push(xRow);
        pointsY.push([vy]);
      }
    });

    if (pointsX.length < activeKeys.length + 1) {
      currentMLRModel = null;
      vifContainer.innerHTML = '<div style="color: var(--text-secondary); padding: 12px;">데이터가 부족합니다.</div>';
      inputsContainer.innerHTML = '';
      resetMLRMetrics();
      updateMLRPrediction();
      return;
    }

    // 2. 다중 회귀 모델 학습
    const mlr = new MLR(pointsX, pointsY);
    
    // 평가 지표 계산
    let sst = 0;
    let sse = 0;
    let sae = 0;
    const yMean = pointsY.reduce((sum, y) => sum + y[0], 0) / pointsY.length;
    const predictedYs = mlr.predict(pointsX);

    pointsY.forEach((yArr, i) => {
      const y = yArr[0];
      const yHat = predictedYs[i][0];
      const err = y - yHat;
      sst += Math.pow(y - yMean, 2);
      sse += err * err;
      sae += Math.abs(err);
    });

    const r2 = 1 - (sse / sst);
    const n = pointsX.length;
    const p = activeKeys.length;
    const adjR2 = 1 - ((1 - r2) * (n - 1) / (n - p - 1));
    const rmse = Math.sqrt(sse / n);
    const mae = sae / n;

    // 3. VIF 계산 (각 변수를 Y로 두고 나머지 변수로 회귀)
    const vifs = [];
    if (p > 1) {
      for (let i = 0; i < p; i++) {
        const subX = pointsX.map(row => row.filter((_, idx) => idx !== i));
        const subY = pointsX.map(row => [row[i]]);
        const subMlr = new MLR(subX, subY);
        const subPredYs = subMlr.predict(subX);
        let subSST = 0;
        let subSSE = 0;
        const subYMean = subY.reduce((sum, y) => sum + y[0], 0) / subY.length;
        subY.forEach((yArr, j) => {
          subSST += Math.pow(yArr[0] - subYMean, 2);
          subSSE += Math.pow(yArr[0] - subPredYs[j][0], 2);
        });
        const subR2 = 1 - (subSSE / subSST);
        // R2가 1에 너무 가깝거나 같으면 VIF가 무한대가 되므로 방어 로직 추가
        const vif = subR2 >= 0.999 ? 999 : 1 / (1 - subR2);
        vifs.push(vif);
      }
    } else {
      vifs.push(1); // 변수가 1개일 땐 다중공선성 없음
    }

    // VIF UI 렌더링
    vifContainer.innerHTML = '';
    activeKeys.forEach((key, idx) => {
      const vif = vifs[idx];
      const isHigh = vif > 10;
      const label = INDEPENDENT_VARS.find(v => v.key === key).label;
      vifContainer.innerHTML += `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: rgba(0,0,0,0.2); border-radius: 6px; border-left: 3px solid ${isHigh ? 'var(--chart-rose)' : 'var(--chart-emerald)'};">
          <span style="font-size: 0.9rem; color: var(--text-primary);">${label}</span>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 0.85rem; color: ${isHigh ? 'var(--chart-rose)' : 'var(--chart-emerald)'}; font-weight: 600;">VIF: ${vif.toFixed(1)}</span>
            ${isHigh ? `<span style="font-size: 0.7rem; background: rgba(244,63,94,0.2); color: var(--chart-rose); padding: 2px 6px; border-radius: 4px;">다중공선성 위험</span>` : ''}
          </div>
        </div>
      `;
    });

    // 4. 모델 성능 UI 업데이트
    const formatBillion = (num) => (num / 100000000).toFixed(1) + '억';
    document.getElementById('mlr-r2').textContent = r2.toFixed(3);
    document.getElementById('mlr-adj-r2').textContent = adjR2.toFixed(3);
    document.getElementById('mlr-rmse').textContent = `± ${formatBillion(rmse)}`;
    document.getElementById('mlr-mae').textContent = `± ${formatBillion(mae)}`;

    // 5. Predictor Inputs 생성
    inputsContainer.innerHTML = '';
    activeKeys.forEach(key => {
      const label = INDEPENDENT_VARS.find(v => v.key === key).label;
      inputsContainer.innerHTML += `
        <div>
          <label style="display: block; font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 4px;">${label}</label>
          <input type="number" class="mlr-pred-input" data-key="${key}" style="width: 100%; padding: 8px; font-size: 0.95rem; border-radius: 4px; border: 1px solid var(--border-subtle); background: rgba(0,0,0,0.2); color: white;" placeholder="0">
        </div>
      `;
    });

    // Predictor Input 이벤트 바인딩
    document.querySelectorAll('.mlr-pred-input').forEach(input => {
      input.addEventListener('input', updateMLRPrediction);
    });

    currentMLRModel = { mlr, rmse };
    
    // 6. Actual vs Predicted Scatter 차트 렌더링
    renderMLRScatter(pointsY.map(y => y[0]), predictedYs.map(y => y[0]));
    
    updateMLRPrediction();
  };

  const updateMLRPrediction = () => {
    const resultEl = document.getElementById('mlr-pred-result');
    const rangeEl = document.getElementById('mlr-pred-range');
    
    if (!currentMLRModel) {
      resultEl.textContent = '변수 선택 대기 중';
      resultEl.style.color = 'var(--text-secondary)';
      rangeEl.textContent = '-';
      return;
    }

    const inputs = document.querySelectorAll('.mlr-pred-input');
    const inputRow = [];
    let hasEmpty = false;
    inputs.forEach(inp => {
      const val = Number(inp.value);
      if (inp.value === '' || isNaN(val)) hasEmpty = true;
      inputRow.push(val);
    });

    if (hasEmpty) {
      resultEl.textContent = '입력 대기 중';
      resultEl.style.color = 'var(--text-secondary)';
      rangeEl.textContent = '-';
      return;
    }

    const predicted = currentMLRModel.mlr.predict([inputRow])[0][0];
    const formatBillion = (num) => (num / 100000000).toFixed(1) + '억원';

    if (predicted <= 0) {
      resultEl.textContent = '예측 불가 (0원 이하)';
      resultEl.style.color = 'var(--chart-rose)';
      rangeEl.textContent = '입력값을 확인해주세요.';
      return;
    }

    resultEl.textContent = formatBillion(predicted);
    resultEl.style.color = 'var(--chart-sky)';
    rangeEl.textContent = `오차범위: ± ${formatBillion(currentMLRModel.rmse)}`;
  };

  // 체크박스 이벤트 바인딩
  document.querySelectorAll('.mlr-var-cb').forEach(cb => {
    cb.addEventListener('change', updateMLRModel);
  });

  // 초기 실행
  updateMLRModel();
}

function resetMLRMetrics() {
  document.getElementById('mlr-r2').textContent = '-';
  document.getElementById('mlr-adj-r2').textContent = '-';
  document.getElementById('mlr-rmse').textContent = '-';
  document.getElementById('mlr-mae').textContent = '-';
  
  const ctx = document.getElementById('chart-mlr-scatter');
  if (ctx) {
    const existingChart = Chart.getChart(ctx);
    if (existingChart) existingChart.destroy();
  }
}

function renderMLRScatter(actualY, predictedY) {
  const ctx = document.getElementById('chart-mlr-scatter');
  if (!ctx) return;
  
  const existingChart = Chart.getChart(ctx);
  if (existingChart) existingChart.destroy();
  
  const scatterData = actualY.map((act, i) => ({ x: act, y: predictedY[i] }));
  const minVal = Math.min(...actualY, ...predictedY);
  const maxVal = Math.max(...actualY, ...predictedY);
  const lineData = [{ x: minVal, y: minVal }, { x: maxVal, y: maxVal }];
  
  const formatBillion = (val) => (val / 100000000).toFixed(0) + '억';
  
  const chart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          type: 'line',
          label: '완전 적합선 (y = x)',
          data: lineData,
          borderColor: 'rgba(255,255,255,0.4)',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 0,
          fill: false,
          order: 1
        },
        {
          type: 'scatter',
          label: '실제 vs 예측',
          data: scatterData,
          backgroundColor: 'rgba(56, 189, 248, 0.6)',
          borderColor: 'rgba(56, 189, 248, 1)',
          borderWidth: 1,
          pointRadius: 3,
          order: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { color: '#94a3b8' } },
        tooltip: {
          callbacks: {
            label: (c) => `실제: ${formatBillion(c.parsed.x)}, 예측: ${formatBillion(c.parsed.y)}`
          }
        },
        datalabels: { display: false }
      },
      scales: {
        x: {
          title: { display: true, text: '실제 공사비 (Actual)', color: '#94a3b8' },
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#94a3b8', callback: formatBillion }
        },
        y: {
          title: { display: true, text: '예측 공사비 (Predicted)', color: '#94a3b8' },
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#94a3b8', callback: formatBillion }
        }
      }
    }
  });
  chartInstances.push(chart);
}
