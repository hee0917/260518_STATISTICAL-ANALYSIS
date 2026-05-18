// ──────────────────────────────────────────────
// SPA Router — Hash 기반 라우팅
// ──────────────────────────────────────────────

class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
    this.rootElement = null;
    this.titleElement = null;
    
    // 이벤트 바인딩
    window.addEventListener('hashchange', this.handleRouteChange.bind(this));
  }

  init(rootElementId, titleElementId) {
    this.rootElement = document.getElementById(rootElementId);
    this.titleElement = document.getElementById(titleElementId);
    
    // 초기 라우팅 실행
    this.handleRouteChange();
  }

  addRoute(path, title, renderFunction) {
    this.routes[path] = { title, render: renderFunction };
  }

  handleRouteChange() {
    // '#' 기호 제거 (예: #/eda -> /eda)
    let path = window.location.hash.slice(1) || '/';
    
    // 등록된 라우트가 없으면 홈으로 리다이렉트
    if (!this.routes[path]) {
      window.location.hash = '/';
      return;
    }

    const route = this.routes[path];
    this.currentRoute = path;

    // 헤더 타이틀 업데이트
    if (this.titleElement) {
      this.titleElement.textContent = route.title;
    }

    // 네비게이션 활성화 상태 업데이트
    this.updateNavLinks(path);

    // 페이지 전환 애니메이션 처리
    if (this.rootElement) {
      this.rootElement.style.opacity = 0;
      this.rootElement.style.transform = 'translateY(10px)';
      
      setTimeout(() => {
        // 콘텐츠 렌더링
        this.rootElement.innerHTML = '';
        route.render(this.rootElement);
        
        // 애니메이션 복구
        this.rootElement.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        this.rootElement.style.opacity = 1;
        this.rootElement.style.transform = 'translateY(0)';
      }, 150); // 페이드 아웃 후 렌더링
    }
  }

  updateNavLinks(path) {
    document.querySelectorAll('.nav-link').forEach(link => {
      if (link.getAttribute('data-route') === path) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }
}

const router = new Router();
export default router;
