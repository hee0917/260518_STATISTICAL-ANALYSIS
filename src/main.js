// ──────────────────────────────────────────────
// 건설공사비 분석 대시보드 — Main Entry Point
// ──────────────────────────────────────────────
import './styles/index.css';
import './styles/layout.css';
import store from './modules/dataStore.js';
import { renderLayout } from './components/layout.js';
import router from './utils/router.js';
import { renderOverview } from './pages/overview.js';
import { renderEDA } from './pages/eda.js';
import { renderCorrelation } from './pages/correlation.js';
import { renderRegression } from './pages/regression.js';
import { renderPrediction } from './pages/prediction.js';
import { renderHero } from './pages/hero.js';
const app = document.querySelector('#app');

app.innerHTML = `
  <div class="loading-screen" id="loading-screen">
    <div class="loading-spinner"></div>
    <p class="loading-text">데이터를 불러오는 중...</p>
  </div>
`;

// 앱 초기화 및 라우팅 설정
async function initApp() {
  try {
    await store.init();
    store.preprocess();

    // 1. 레이아웃 렌더링
    renderLayout(app);

    // 2. 라우트 등록
    router.addRoute('/', '환영합니다 (Welcome)', renderHero);
    router.addRoute('/overview', '개요 대시보드', renderOverview);
    router.addRoute('/eda', '데이터 탐색 (EDA)', renderEDA);
    router.addRoute('/correlation', '상관분석', renderCorrelation);
    router.addRoute('/regression', '회귀분석', renderRegression);
    router.addRoute('/prediction', '예측 모델', renderPrediction);

    // 3. 라우터 시작
    router.init('router-view', 'page-title');

  } catch (err) {
    console.error(err);
    app.innerHTML = `
      <div class="init-error">
        <div class="init-icon">❌</div>
        <h2>데이터 로드 실패</h2>
        <p>${err.message}</p>
        <p class="init-hint">public/data/pbs_chungsa_db.csv 파일을 확인해주세요.</p>
      </div>
    `;
  }
}

// 다크모드 토글 버튼 이벤트 위임 (추후 확장을 고려해 body에 바인딩)
document.body.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('button[title="다크모드 토글"]');
  if (toggleBtn) {
    // 다크모드 토글 로직 추가 예정
    alert('다크모드 토글은 Phase 2 후반부에 추가됩니다!');
  }
});

// 실행
initApp();
