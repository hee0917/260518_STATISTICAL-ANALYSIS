// ──────────────────────────────────────────────
// 페이지 플레이스홀더 (Phase 3~5에서 실제 구현)
// ──────────────────────────────────────────────

export function renderOverview(container) {
  container.innerHTML = `
    <div class="page-content">
      <h3 style="margin-bottom: var(--space-4)">Phase 3: 개요 대시보드 개발 예정</h3>
      <div class="grid gap-4" style="grid-template-columns: repeat(4, 1fr);">
        <div class="skeleton" style="height: 120px;"></div>
        <div class="skeleton" style="height: 120px;"></div>
        <div class="skeleton" style="height: 120px;"></div>
        <div class="skeleton" style="height: 120px;"></div>
      </div>
      <div class="skeleton" style="height: 400px; margin-top: var(--space-4);"></div>
    </div>
  `;
}

export function renderEDA(container) {
  container.innerHTML = `
    <div class="page-content">
      <h3 style="margin-bottom: var(--space-4)">Phase 3: 데이터 탐색 (EDA) 개발 예정</h3>
      <div class="skeleton" style="height: 60vh;"></div>
    </div>
  `;
}

export function renderCorrelation(container) {
  container.innerHTML = `
    <div class="page-content">
      <h3 style="margin-bottom: var(--space-4)">Phase 4: 상관분석 모듈 개발 예정</h3>
      <div class="skeleton" style="height: 60vh;"></div>
    </div>
  `;
}

export function renderRegression(container) {
  container.innerHTML = `
    <div class="page-content">
      <h3 style="margin-bottom: var(--space-4)">Phase 4: 회귀분석 모듈 개발 예정</h3>
      <div class="skeleton" style="height: 60vh;"></div>
    </div>
  `;
}

export function renderPrediction(container) {
  container.innerHTML = `
    <div class="page-content">
      <h3 style="margin-bottom: var(--space-4)">Phase 5: 예측 모델링 개발 예정</h3>
      <div class="skeleton" style="height: 60vh;"></div>
    </div>
  `;
}
