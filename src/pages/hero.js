export function renderHero(container) {
  container.innerHTML = `
    <div class="page-content fade-in" style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 80vh; text-align: center; position: relative;">
      
      <!-- 배경 장식 엘리먼트 -->
      <div style="position: absolute; top: -100px; left: -100px; width: 400px; height: 400px; background: radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; pointer-events: none;"></div>
      <div style="position: absolute; bottom: -100px; right: -100px; width: 500px; height: 500px; background: radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; pointer-events: none;"></div>
      
      <div style="z-index: 10;">
        <div style="display: inline-block; padding: 6px 16px; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.2); border-radius: 20px; color: var(--chart-sky); font-size: 0.9rem; font-weight: 600; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px;">
          Next-Gen Cost Analytics
        </div>
        
        <h1 style="font-size: 3.5rem; font-weight: 800; line-height: 1.2; color: #ffffff; margin-bottom: 20px; text-shadow: 0 4px 20px rgba(0,0,0,0.5);">
          데이터 기반 건설공사비<br/>
          <span style="background: linear-gradient(90deg, var(--chart-sky), var(--chart-indigo)); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">예측의 새로운 패러다임</span>
        </h1>
        
        <p style="font-size: 1.2rem; color: var(--text-secondary); max-width: 600px; margin: 0 auto 40px auto; line-height: 1.6;">
          공공건축물 267개 사업의 데이터를 분석하여 통계적 패턴을 발견하고, <br/>
          머신러닝 앙상블 모델로 미래 공사비를 정확하게 예측합니다.
        </p>
        
        <div style="display: flex; gap: 16px; justify-content: center;">
          <a href="#/overview" style="display: inline-flex; align-items: center; justify-content: center; padding: 14px 32px; background: linear-gradient(135deg, var(--chart-sky), var(--chart-indigo)); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 1.1rem; box-shadow: 0 4px 15px rgba(56, 189, 248, 0.3); transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(56, 189, 248, 0.4)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 15px rgba(56, 189, 248, 0.3)';">
            대시보드 시작하기
            <svg style="margin-left: 8px; width: 20px; height: 20px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
          </a>
          <a href="#/eda" style="display: inline-flex; align-items: center; justify-content: center; padding: 14px 32px; background: rgba(255,255,255,0.05); color: var(--text-primary); text-decoration: none; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; font-weight: 600; font-size: 1.1rem; transition: background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.1)';" onmouseout="this.style.background='rgba(255,255,255,0.05)';">
            데이터 탐색(EDA)
          </a>
        </div>
      </div>
      
      <!-- 기능 요약 카드 -->
      <div class="grid" style="grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 80px; width: 100%; max-width: 1000px; z-index: 10;">
        <div class="card glass-panel" style="background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.05); transition: transform 0.3s;" onmouseover="this.style.transform='translateY(-5px)';" onmouseout="this.style.transform='translateY(0)';">
          <div style="font-size: 2rem; margin-bottom: 12px;">📊</div>
          <h3 style="font-size: 1.1rem; color: #fff; margin-bottom: 8px;">다차원 데이터 탐색</h3>
          <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5;">시설, 용도, 지역 등 146개의 특성정보를 바탕으로 건설 데이터의 인사이트를 시각적으로 분석합니다.</p>
        </div>
        <div class="card glass-panel" style="background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.05); transition: transform 0.3s;" onmouseover="this.style.transform='translateY(-5px)';" onmouseout="this.style.transform='translateY(0)';">
          <div style="font-size: 2rem; margin-bottom: 12px;">📐</div>
          <h3 style="font-size: 1.1rem; color: #fff; margin-bottom: 8px;">고급 통계 분석</h3>
          <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5;">상관분석, 이상치 탐지(IQR), 분산분석(ANOVA)을 통해 신뢰할 수 있는 통계적 근거를 제시합니다.</p>
        </div>
        <div class="card glass-panel" style="background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.05); transition: transform 0.3s;" onmouseover="this.style.transform='translateY(-5px)';" onmouseout="this.style.transform='translateY(0)';">
          <div style="font-size: 2rem; margin-bottom: 12px;">🤖</div>
          <h3 style="font-size: 1.1rem; color: #fff; margin-bottom: 8px;">머신러닝 예측 앙상블</h3>
          <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5;">다중선형, Ridge, Random Forest 등 최적화된 예측 모델로 공사비 오차 범위를 최소화합니다.</p>
        </div>
      </div>
      
    </div>
  `;
}
