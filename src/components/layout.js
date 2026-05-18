// ──────────────────────────────────────────────
// 레이아웃 컴포넌트 (Sidebar, Header, Main Container)
// ──────────────────────────────────────────────
import store from '../modules/dataStore.js';

export function renderLayout(rootElement) {
  rootElement.innerHTML = `
    <div class="app-layout">
      <!-- Sidebar Navigation -->
      <nav class="sidebar glass-panel">
        <div class="sidebar-brand">
          <div class="brand-logo">C</div>
          <span class="brand-text">Cost Analytics</span>
        </div>
        
        <ul class="nav-list">
          <li class="nav-item">
            <a href="#/" class="nav-link active" data-route="/">
              <span class="nav-icon">🏠</span>
              <span class="nav-text">홈 (Home)</span>
            </a>
          </li>
          <li class="nav-item">
            <a href="#/overview" class="nav-link" data-route="/overview">
              <span class="nav-icon">📊</span>
              <span class="nav-text">개요 (Overview)</span>
            </a>
          </li>
          <li class="nav-item">
            <a href="#/eda" class="nav-link" data-route="/eda">
              <span class="nav-icon">🔍</span>
              <span class="nav-text">데이터 탐색 (EDA)</span>
            </a>
          </li>
          <li class="nav-item">
            <a href="#/correlation" class="nav-link" data-route="/correlation">
              <span class="nav-icon">📈</span>
              <span class="nav-text">상관분석</span>
            </a>
          </li>
          <li class="nav-item">
            <a href="#/regression" class="nav-link" data-route="/regression">
              <span class="nav-icon">📐</span>
              <span class="nav-text">회귀분석</span>
            </a>
          </li>
          <li class="nav-item">
            <a href="#/prediction" class="nav-link" data-route="/prediction">
              <span class="nav-icon">🤖</span>
              <span class="nav-text">예측 모델</span>
            </a>
          </li>
        </ul>
        
        <div class="sidebar-footer">
          <div class="data-status">
            <span class="status-dot"></span>
            <span class="status-text">데이터 연결됨 (${store.processedData ? store.processedData.length : 0}건)</span>
          </div>
        </div>
      </nav>

      <!-- Main Content Area -->
      <div class="main-wrapper">
        <!-- Top Header -->
        <header class="top-header glass-panel">
          <h2 class="page-title" id="page-title">개요 대시보드</h2>
          <div class="header-actions">
            <button class="btn btn-secondary btn-icon" title="다크모드 토글">🌙</button>
            <button class="btn btn-secondary btn-icon" title="데이터 내보내기">📥</button>
          </div>
        </header>

        <!-- Router View Container -->
        <main class="content-container" id="router-view">
          <!-- 페이지 콘텐츠가 여기에 마운트됩니다. -->
        </main>
      </div>
    </div>
  `;
}
