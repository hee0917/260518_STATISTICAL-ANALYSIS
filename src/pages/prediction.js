import store from '../modules/dataStore.js';
import MLR from 'ml-regression-multivariate-linear';
import { Matrix, solve } from 'ml-matrix';
import { RandomForestRegression } from 'ml-random-forest';
import { Chart } from 'chart.js';
import Papa from 'papaparse';
import { CHART_COLORS } from '../utils/chartConfig.js';

let chartInstances = [];

// 분석에 사용할 주요 변수들
const CONTINUOUS_VARS = [
  { key: 'X11_연면적(M2)', label: '연면적(㎡)' },
  { key: 'X12_대지면적(M2)', label: '대지면적(㎡)' },
  { key: 'X13_건축면적(M2)', label: '건축면적(㎡)' },
  { key: 'X22_공사기간(일)', label: '공사기간(일)' },
  { key: 'X09_지상층수', label: '지상층수' },
  { key: 'X08_지하층수', label: '지하층수' }
];

export function renderPrediction(container) {
  chartInstances.forEach(c => c.destroy());
  chartInstances = [];

  const data = store.processedData;
  if (!data || data.length === 0) {
    container.innerHTML = '<div class="page-content">데이터가 없습니다.</div>';
    return;
  }

  container.innerHTML = `
    <div class="page-content fade-in">
      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">머신러닝 기반 공사비 예측 모델 (Prediction Models)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">다중 선형 회귀(MLR), 릿지 회귀(Ridge), 랜덤 포레스트(Random Forest) 모델을 앙상블하여 최적의 예측 성능을 도출합니다.</p>
      </div>

      <div class="grid gap-4" style="grid-template-columns: 2fr 1fr; align-items: start;">
        
        <!-- 왼쪽 컬럼: 모델 설정 및 성능 비교 대시보드 -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          
          <!-- 모델 설정 및 학습 컨트롤 -->
          <div class="card">
            <div class="flex justify-between items-center" style="margin-bottom: var(--space-3);">
              <h3 class="chart-title" style="margin: 0; padding: 0; border: none;">모델 하이퍼파라미터 (Hyperparameters)</h3>
              <button id="btn-train-models" class="btn" style="background: var(--chart-emerald); color: #fff; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: 600;">
                모델 재학습 (Train Models)
              </button>
            </div>
            <div class="grid gap-4" style="grid-template-columns: 1fr 1fr;">
              <!-- Ridge 파라미터 -->
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                <label style="display: flex; justify-content: space-between; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 8px;">
                  <span>Ridge 정규화 (Alpha)</span>
                  <span id="ridge-alpha-val" style="color: var(--chart-sky); font-weight: 600;">1.0</span>
                </label>
                <input type="range" id="ridge-alpha" min="-3" max="3" step="0.5" value="0" style="width: 100%; accent-color: var(--chart-sky);">
                <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-secondary); margin-top: 4px;">
                  <span>1e-3</span><span>1e3</span>
                </div>
              </div>
              
              <!-- Random Forest 파라미터 -->
              <div style="background: rgba(0,0,0,0.2); padding: 12px; border-radius: 8px; border: 1px solid var(--border-subtle);">
                <label style="display: flex; justify-content: space-between; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 8px;">
                  <span>Random Forest 트리 개수 (n_estimators)</span>
                  <span id="rf-estimators-val" style="color: var(--chart-indigo); font-weight: 600;">50</span>
                </label>
                <input type="range" id="rf-estimators" min="10" max="200" step="10" value="50" style="width: 100%; accent-color: var(--chart-indigo);">
              </div>
            </div>
          </div>

          <!-- 모델 성능 비교 (테이블 & Scatter) -->
          <div class="card">
            <h3 class="chart-title">모델 예측 성능 비교 (Model Performance)</h3>
            
            <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem; margin-bottom: 16px;">
              <thead>
                <tr style="border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
                  <th style="padding: 8px;">모델 (Model)</th>
                  <th style="padding: 8px;">R² Score</th>
                  <th style="padding: 8px;">MAE (평균절대오차)</th>
                  <th style="padding: 8px;">RMSE</th>
                </tr>
              </thead>
              <tbody id="model-metrics-tbody">
                <tr><td colspan="4" style="text-align: center; padding: 20px; color: var(--text-secondary);">모델을 학습해주세요.</td></tr>
              </tbody>
            </table>

            <div class="chart-container" style="height: 300px;">
              <canvas id="chart-model-compare"></canvas>
            </div>
          </div>
          
        </div>

        <!-- 오른쪽 컬럼: 인터랙티브 예측기 & Feature Importance -->
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          
          <!-- 실시간 앙상블 예측기 -->
          <div class="card" style="border: 1px solid rgba(139, 92, 246, 0.4); background: linear-gradient(180deg, rgba(139,92,246,0.05) 0%, rgba(0,0,0,0) 100%);">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(139, 92, 246, 0.2); padding-bottom: 12px; margin-bottom: 16px;">
              <h3 class="chart-title" style="margin: 0; padding: 0; border: none; color: var(--chart-indigo);">Ensemble 공사비 예측기</h3>
              <span style="font-size: 0.75rem; background: rgba(139, 92, 246, 0.2); color: var(--chart-indigo); padding: 2px 6px; border-radius: 4px; font-weight: bold;">LIVE</span>
            </div>
            
            <div class="grid gap-3" style="grid-template-columns: 1fr 1fr; margin-bottom: 16px;">
              ${CONTINUOUS_VARS.map(v => `
                <div>
                  <label style="display: block; font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 4px;">${v.label}</label>
                  <input type="number" class="pred-live-input" data-key="${v.key}" style="width: 100%; padding: 6px 10px; font-size: 0.9rem; border-radius: 4px; border: 1px solid var(--border-subtle); background: rgba(0,0,0,0.3); color: white;" placeholder="0">
                </div>
              `).join('')}
            </div>

            <div style="background: rgba(139, 92, 246, 0.1); padding: 16px; border-radius: 8px; text-align: center; border: 1px solid rgba(139, 92, 246, 0.2);">
              <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 4px;">앙상블 예상 총공사비 (MLR + Ridge + RF 평균)</div>
              <div id="ensemble-pred-result" style="font-size: 1.8rem; font-weight: 700; color: var(--chart-indigo); text-shadow: 0 0 10px rgba(139,92,246,0.3);">입력 대기 중</div>
              <div id="ensemble-pred-range" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px;">-</div>
            </div>
            
            <div id="individual-preds" style="margin-top: 12px; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem;">
              <div style="display: flex; justify-content: space-between; color: var(--text-secondary);"><span style="display: flex; align-items: center; gap:4px;"><div style="width:8px;height:8px;border-radius:50%;background:var(--chart-sky);"></div> MLR</span> <span id="pred-val-mlr">-</span></div>
              <div style="display: flex; justify-content: space-between; color: var(--text-secondary);"><span style="display: flex; align-items: center; gap:4px;"><div style="width:8px;height:8px;border-radius:50%;background:var(--chart-emerald);"></div> Ridge</span> <span id="pred-val-ridge">-</span></div>
              <div style="display: flex; justify-content: space-between; color: var(--text-secondary);"><span style="display: flex; align-items: center; gap:4px;"><div style="width:8px;height:8px;border-radius:50%;background:var(--chart-rose);"></div> Random Forest</span> <span id="pred-val-rf">-</span></div>
            </div>
          </div>

        </div>
      </div>

      <!-- 데이터 필터링 & 내보내기 섹션 -->
      <hr style="border: none; border-top: 1px solid var(--border-subtle); margin: var(--space-5) 0;">
      
      <div class="header-section" style="margin-bottom: var(--space-4);">
        <h2 style="font-size: 1.5rem; font-weight: 600; color: var(--text-primary);">데이터 필터링 및 내보내기 (Data Export)</h2>
        <p style="color: var(--text-secondary); margin-top: 8px;">원하는 조건으로 데이터를 필터링하고 분석에 사용된 전처리 데이터를 CSV 파일로 다운로드합니다. (엑셀 호환)</p>
      </div>

      <div class="card" style="margin-bottom: var(--space-4);">
        <div class="grid gap-3" style="grid-template-columns: repeat(4, 1fr); align-items: end;">
          <div>
            <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 6px;">용도구분</label>
            <select id="export-filter-usage" class="form-select" style="width: 100%; padding: 8px;">
              <option value="ALL">전체 용도</option>
              ${buildUsageOptions(data)}
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 6px;">신증축구분</label>
            <select id="export-filter-new" class="form-select" style="width: 100%; padding: 8px;">
              <option value="ALL">전체</option>
              <option value="신축">신축</option>
              <option value="증축">증축</option>
              <option value="개축">개축</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 6px;">발주년 (최소~최대)</label>
            <div style="display: flex; gap: 8px;">
              <input type="number" id="export-filter-year-min" class="form-input" style="width: 50%; padding: 8px; font-size: 0.9rem;" placeholder="2016" value="2016">
              <input type="number" id="export-filter-year-max" class="form-input" style="width: 50%; padding: 8px; font-size: 0.9rem;" placeholder="2024" value="2024">
            </div>
          </div>
          <div>
            <button id="btn-export-csv" class="btn" style="width: 100%; background: var(--chart-emerald); color: #fff; padding: 10px; font-weight: 600; border-radius: 4px; border: none; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 8px;">
              <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              CSV 다운로드
            </button>
          </div>
        </div>
      </div>

      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <h3 class="chart-title" style="margin: 0; border: none; padding: 0;">필터링 결과 미리보기</h3>
          <span id="export-result-count" style="font-size: 0.85rem; background: rgba(255,255,255,0.1); padding: 4px 10px; border-radius: 12px; color: var(--text-primary);">- 건</span>
        </div>
        <div style="max-height: 400px; overflow-y: auto; border: 1px solid var(--border-subtle); border-radius: 6px;">
          <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem; white-space: nowrap;">
            <thead style="position: sticky; top: 0; background: var(--bg-card); box-shadow: 0 1px 0 var(--border-subtle);">
              <tr style="color: var(--text-secondary);">
                <th style="padding: 10px 8px;">사업코드</th>
                <th style="padding: 10px 8px;">사업명</th>
                <th style="padding: 10px 8px;">용도구분</th>
                <th style="padding: 10px 8px;">신증축구분</th>
                <th style="padding: 10px 8px;">발주년</th>
                <th style="padding: 10px 8px;">연면적(㎡)</th>
                <th style="padding: 10px 8px;">총공사비(원)</th>
              </tr>
            </thead>
            <tbody id="export-table-body">
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  setTimeout(() => {
    initPredictionModels(data);
    initDataExport(data);
  }, 50);
}

// ──────────────────────────────────────────────
// 모델 파이프라인 및 인터랙션 로직
// ──────────────────────────────────────────────

let trainedModels = null; // { mlr, ridge, rf, stats }

function initPredictionModels(data) {
  // 슬라이더 이벤트 바인딩
  const alphaSlider = document.getElementById('ridge-alpha');
  const alphaVal = document.getElementById('ridge-alpha-val');
  alphaSlider.addEventListener('input', (e) => {
    alphaVal.textContent = Math.pow(10, parseFloat(e.target.value)).toFixed(3);
  });

  const rfSlider = document.getElementById('rf-estimators');
  const rfVal = document.getElementById('rf-estimators-val');
  rfSlider.addEventListener('input', (e) => {
    rfVal.textContent = e.target.value;
  });

  const trainBtn = document.getElementById('btn-train-models');
  trainBtn.addEventListener('click', () => {
    const alpha = Math.pow(10, parseFloat(alphaSlider.value));
    const estimators = parseInt(rfSlider.value, 10);
    trainAllModels(data, alpha, estimators);
  });

  // 예측기 인풋 이벤트 바인딩
  document.querySelectorAll('.pred-live-input').forEach(inp => {
    inp.addEventListener('input', updateLivePrediction);
  });

  // 초기 학습 1회 실행
  trainAllModels(data, 1.0, 50);
}

/**
 * MLR, Ridge, Random Forest 학습 및 평가
 */
function trainAllModels(data, ridgeAlpha, rfEstimators) {
  const trainBtn = document.getElementById('btn-train-models');
  trainBtn.textContent = '학습 중...';
  trainBtn.style.opacity = '0.7';
  trainBtn.disabled = true;

  // 데이터 준비 (스케일링 생략하고 원본 스케일 사용, RF는 트리 모델이므로 스케일 무관, Ridge는 스케일링 필요하나 이번 데모에서는 MLR과 비교를 위해 직관적으로 구현)
  const X = [];
  const Y = [];
  const keys = CONTINUOUS_VARS.map(v => v.key);

  data.forEach(d => {
    let isValid = true;
    const row = [1]; // Bias term (intercept) for MLR & Ridge
    for (const k of keys) {
      const val = Number(d[k]);
      if (isNaN(val)) { isValid = false; break; }
      row.push(val);
    }
    const vy = Number(d['Y001_총공사비']);
    if (isNaN(vy)) isValid = false;

    if (isValid) {
      X.push(row);
      Y.push(vy);
    }
  });

  if (X.length < 10) {
    alert("학습할 유효 데이터가 부족합니다.");
    trainBtn.textContent = '모델 재학습 (Train Models)';
    trainBtn.style.opacity = '1';
    trainBtn.disabled = false;
    return;
  }

  // 1. MLR 학습 (ml-regression-multivariate-linear)
  // MLR 라이브러리는 bias를 자동 처리하므로 X_no_bias 사용
  const X_no_bias = X.map(row => row.slice(1));
  const Y_2d = Y.map(y => [y]);
  const mlrModel = new MLR(X_no_bias, Y_2d);

  // 2. Ridge 학습 (수동 행렬 연산)
  const X_mat = new Matrix(X);
  const Y_mat = new Matrix(Y_2d);
  const Xt = X_mat.transpose();
  const XtX = Xt.mmul(X_mat);
  const I = Matrix.eye(X_mat.columns, X_mat.columns).mul(ridgeAlpha);
  I.set(0, 0, 0); // Do not regularize bias
  const ridgeWeights = solve(XtX.add(I), Xt.mmul(Y_mat));
  const ridgeModel = {
    predict: (inputs) => {
      const inpMat = new Matrix(inputs);
      return inpMat.mmul(ridgeWeights).to2DArray();
    }
  };

  // 3. Random Forest 학습
  // 시간이 걸릴 수 있으므로 setTimeout으로 UI 쓰레드 양보 후 실행
  setTimeout(() => {
    const rfModel = new RandomForestRegression({
      seed: 42,
      maxFeatures: Math.max(1, Math.floor(keys.length / 3)),
      replacement: true,
      nEstimators: rfEstimators
    });
    rfModel.train(X_no_bias, Y); // RF는 Y를 1D array로 받음

    // 평가
    const stats = evaluateModels(X, X_no_bias, Y, mlrModel, ridgeModel, rfModel);
    
    trainedModels = { mlr: mlrModel, ridge: ridgeModel, rf: rfModel, stats };
    
    renderModelMetrics(stats);
    renderCompareScatter(stats.predictions, Y);
    updateLivePrediction();

    trainBtn.textContent = '모델 재학습 (Train Models)';
    trainBtn.style.opacity = '1';
    trainBtn.disabled = false;
  }, 10);
}

function evaluateModels(X, X_no_bias, Y, mlrModel, ridgeModel, rfModel) {
  const n = Y.length;
  const yMean = Y.reduce((sum, y) => sum + y, 0) / n;
  let sst = 0;
  Y.forEach(y => sst += Math.pow(y - yMean, 2));

  const preds = {
    mlr: mlrModel.predict(X_no_bias).map(v => v[0]),
    ridge: ridgeModel.predict(X).map(v => v[0]),
    rf: rfModel.predict(X_no_bias)
  };

  const getMetrics = (predicted) => {
    let sse = 0;
    let sae = 0;
    for (let i = 0; i < n; i++) {
      const err = Y[i] - predicted[i];
      sse += err * err;
      sae += Math.abs(err);
    }
    return {
      r2: 1 - (sse / sst),
      rmse: Math.sqrt(sse / n),
      mae: sae / n
    };
  };

  return {
    mlr: getMetrics(preds.mlr),
    ridge: getMetrics(preds.ridge),
    rf: getMetrics(preds.rf),
    predictions: preds
  };
}

function renderModelMetrics(stats) {
  const formatBillion = (val) => (val / 100000000).toFixed(1) + '억';
  const tbody = document.getElementById('model-metrics-tbody');
  
  const createRow = (name, color, m) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 10px 8px; font-weight: 600; color: ${color};"><div style="display:flex;align-items:center;gap:6px;"><div style="width:10px;height:10px;border-radius:50%;background:${color};"></div>${name}</div></td>
      <td style="padding: 10px 8px;">${m.r2.toFixed(3)}</td>
      <td style="padding: 10px 8px;">${formatBillion(m.mae)}</td>
      <td style="padding: 10px 8px;">${formatBillion(m.rmse)}</td>
    </tr>
  `;

  tbody.innerHTML = 
    createRow('다중선형 (MLR)', 'var(--chart-sky)', stats.mlr) +
    createRow('릿지 (Ridge)', 'var(--chart-emerald)', stats.ridge) +
    createRow('랜덤포레스트 (RF)', 'var(--chart-rose)', stats.rf);
}

function renderCompareScatter(preds, actualY) {
  const ctx = document.getElementById('chart-model-compare');
  if (!ctx) return;

  const existingChart = Chart.getChart(ctx);
  if (existingChart) existingChart.destroy();

  const minVal = Math.min(...actualY);
  const maxVal = Math.max(...actualY);
  const lineData = [{x: minVal, y: minVal}, {x: maxVal, y: maxVal}];

  // 다운샘플링: 너무 많으면 렌더링 느리므로 최대 100개 랜덤 샘플링
  const step = Math.max(1, Math.floor(actualY.length / 100));
  const sample = (arr) => arr.filter((_, i) => i % step === 0);

  const actSample = sample(actualY);
  const mlrSample = sample(preds.mlr);
  const ridgeSample = sample(preds.ridge);
  const rfSample = sample(preds.rf);

  const formatBillion = (val) => (val / 100000000).toFixed(0) + '억';

  const chart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          type: 'line',
          label: '완전 적합 (y=x)',
          data: lineData,
          borderColor: 'rgba(255,255,255,0.4)',
          borderDash: [5, 5],
          pointRadius: 0,
          fill: false,
          order: 1
        },
        {
          label: 'MLR',
          data: actSample.map((a, i) => ({x: a, y: mlrSample[i]})),
          backgroundColor: 'rgba(56, 189, 248, 0.5)',
          order: 2
        },
        {
          label: 'Ridge',
          data: actSample.map((a, i) => ({x: a, y: ridgeSample[i]})),
          backgroundColor: 'rgba(16, 185, 129, 0.5)',
          order: 3
        },
        {
          label: 'Random Forest',
          data: actSample.map((a, i) => ({x: a, y: rfSample[i]})),
          backgroundColor: 'rgba(244, 63, 94, 0.5)',
          order: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8' } },
        datalabels: { display: false }
      },
      scales: {
        x: { title: { display: true, text: '실제 공사비', color: '#94a3b8' }, ticks: { color: '#94a3b8', callback: formatBillion }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { title: { display: true, text: '예측 공사비', color: '#94a3b8' }, ticks: { color: '#94a3b8', callback: formatBillion }, grid: { color: 'rgba(255,255,255,0.05)' } }
      }
    }
  });
  chartInstances.push(chart);
}

function updateLivePrediction() {
  const inputs = document.querySelectorAll('.pred-live-input');
  const X_no_bias = [];
  const X_with_bias = [1];
  let hasEmpty = false;

  inputs.forEach(inp => {
    const val = parseFloat(inp.value);
    if (isNaN(val)) hasEmpty = true;
    X_no_bias.push(val);
    X_with_bias.push(val);
  });

  const resultEl = document.getElementById('ensemble-pred-result');
  const rangeEl = document.getElementById('ensemble-pred-range');
  const mlrEl = document.getElementById('pred-val-mlr');
  const ridgeEl = document.getElementById('pred-val-ridge');
  const rfEl = document.getElementById('pred-val-rf');

  if (!trainedModels || hasEmpty) {
    resultEl.textContent = '값을 입력해주세요';
    resultEl.style.color = 'var(--text-secondary)';
    rangeEl.textContent = '-';
    mlrEl.textContent = '-';
    ridgeEl.textContent = '-';
    rfEl.textContent = '-';
    return;
  }

  const mlrPred = trainedModels.mlr.predict([X_no_bias])[0][0];
  const ridgePred = trainedModels.ridge.predict([X_with_bias])[0][0];
  const rfPred = trainedModels.rf.predict([X_no_bias])[0];

  const ensemblePred = (mlrPred + ridgePred + rfPred) / 3;
  const ensembleError = (trainedModels.stats.mlr.mae + trainedModels.stats.ridge.mae + trainedModels.stats.rf.mae) / 3;

  const formatMoney = (val) => new Intl.NumberFormat('ko-KR').format(Math.round(val)) + '원';
  const formatBillion = (val) => (val / 100000000).toFixed(1) + '억원';

  if (ensemblePred <= 0) {
    resultEl.textContent = '예측 불가';
    resultEl.style.color = 'var(--chart-rose)';
    return;
  }

  resultEl.textContent = formatBillion(ensemblePred);
  resultEl.style.color = 'var(--chart-indigo)';
  rangeEl.textContent = `오차범위: ± ${formatBillion(ensembleError)}`;
  
  mlrEl.textContent = formatBillion(mlrPred);
  ridgeEl.textContent = formatBillion(ridgePred);
  rfEl.textContent = formatBillion(rfPred);
}

// ──────────────────────────────────────────────
// 데이터 필터링 및 내보내기 로직 (Task 5.3)
// ──────────────────────────────────────────────

function buildUsageOptions(data) {
  const usages = [...new Set(data.map(d => d['X02_용도구분']).filter(Boolean))].sort();
  return usages.map(u => `<option value="${u}">${u}</option>`).join('');
}

function initDataExport(data) {
  const filterUsage = document.getElementById('export-filter-usage');
  const filterNew = document.getElementById('export-filter-new');
  const filterYearMin = document.getElementById('export-filter-year-min');
  const filterYearMax = document.getElementById('export-filter-year-max');
  const btnExport = document.getElementById('btn-export-csv');
  const tbody = document.getElementById('export-table-body');
  const countBadge = document.getElementById('export-result-count');

  const updateTable = () => {
    const usage = filterUsage.value;
    const newOrExt = filterNew.value;
    const yMin = Number(filterYearMin.value) || 0;
    const yMax = Number(filterYearMax.value) || 9999;

    let filtered = data.filter(d => {
      const u = d['X02_용도구분'];
      const ne = d['X04_신증축구분'];
      const y = Number(d['X20_발주년']);
      
      if (usage !== 'ALL' && u !== usage) return false;
      if (newOrExt !== 'ALL' && ne !== newOrExt) return false;
      if (!isNaN(y) && (y < yMin || y > yMax)) return false;
      
      return true;
    });

    countBadge.textContent = `${filtered.length} 건`;

    const formatNum = (v) => v ? new Intl.NumberFormat('ko-KR').format(Math.round(v)) : '-';

    // 렌더링 성능을 위해 상위 50개만 표시
    const renderData = filtered.slice(0, 50);
    if (renderData.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px; color: var(--text-secondary);">조건에 맞는 결과가 없습니다.</td></tr>';
      return;
    }

    tbody.innerHTML = renderData.map(d => `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
        <td style="padding: 10px 8px;">${d['A_사업코드'] || '-'}</td>
        <td style="padding: 10px 8px; color: var(--text-primary); max-width: 250px; overflow: hidden; text-overflow: ellipsis;" title="${d['B_사업명']}">${d['B_사업명'] || '-'}</td>
        <td style="padding: 10px 8px;">${d['X02_용도구분'] || '-'}</td>
        <td style="padding: 10px 8px;">${d['X04_신증축구분'] || '-'}</td>
        <td style="padding: 10px 8px;">${d['X20_발주년'] || '-'}</td>
        <td style="padding: 10px 8px; font-variant-numeric: tabular-nums;">${formatNum(d['X11_연면적(M2)'])}</td>
        <td style="padding: 10px 8px; font-weight: 500; color: var(--chart-emerald); font-variant-numeric: tabular-nums;">${formatNum(d['Y001_총공사비'])}</td>
      </tr>
    `).join('');

    if (filtered.length > 50) {
      tbody.innerHTML += `<tr><td colspan="7" style="text-align:center; padding: 12px; color: var(--text-secondary); font-size: 0.8rem; background: rgba(0,0,0,0.2);">+ ${filtered.length - 50} 건의 데이터가 더 있습니다. CSV를 다운로드하여 전체를 확인하세요.</td></tr>`;
    }
  };

  const downloadCSV = () => {
    const usage = filterUsage.value;
    const newOrExt = filterNew.value;
    const yMin = Number(filterYearMin.value) || 0;
    const yMax = Number(filterYearMax.value) || 9999;

    let filtered = data.filter(d => {
      const u = d['X02_용도구분'];
      const ne = d['X04_신증축구분'];
      const y = Number(d['X20_발주년']);
      if (usage !== 'ALL' && u !== usage) return false;
      if (newOrExt !== 'ALL' && ne !== newOrExt) return false;
      if (!isNaN(y) && (y < yMin || y > yMax)) return false;
      return true;
    });

    if (filtered.length === 0) {
      alert('다운로드할 데이터가 없습니다.');
      return;
    }

    // PapaParse로 CSV 변환
    const csvStr = Papa.unparse(filtered);
    
    // 엑셀에서 한글 깨짐 방지를 위한 BOM(Byte Order Mark) 추가
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvStr], { type: 'text/csv;charset=utf-8;' }); 
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `건설공사비_전처리데이터_추출_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  filterUsage.addEventListener('change', updateTable);
  filterNew.addEventListener('change', updateTable);
  filterYearMin.addEventListener('input', updateTable);
  filterYearMax.addEventListener('input', updateTable);
  btnExport.addEventListener('click', downloadCSV);

  updateTable();
}

