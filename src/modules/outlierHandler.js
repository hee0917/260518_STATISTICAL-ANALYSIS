// ──────────────────────────────────────────────
// 이상치 처리 모듈 — IQR + Winsorizing
// ──────────────────────────────────────────────
// - IQR 방식으로 이상치 판별
// - 데이터 삭제 없이 상하한값으로 대체 (Winsorizing)
// - 상한: Q3 + 1.5 × IQR, 하한: Q1 - 1.5 × IQR
// ──────────────────────────────────────────────

/**
 * IQR 기반 이상치 탐지 및 Winsorizing 처리
 * @param {Object[]} data - 데이터 배열
 * @param {Object} columnMeta - 컬럼 메타데이터
 * @param {string[]} [targetCols] - 처리할 컬럼 목록 (미지정 시 numeric independent 전체)
 * @returns {{ data: Object[], log: Object[], bounds: Object }}
 */
export function handleOutliers(data, columnMeta, targetCols) {
  const log = [];
  const bounds = {};
  const result = data.map(r => ({ ...r }));

  const cols = targetCols || Object.entries(columnMeta)
    .filter(([, m]) => m.type === 'numeric' && (m.role === 'independent' || m.role === 'target'))
    .map(([col]) => col);

  for (const col of cols) {
    const meta = columnMeta[col];
    if (!meta || meta.type !== 'numeric') continue;

    // Q1, Q3, IQR 계산
    const values = result
      .map(r => r[col])
      .filter(v => v !== null && typeof v === 'number')
      .sort((a, b) => a - b);

    if (values.length < 4) continue;

    const q1 = getPercentile(values, 25);
    const q3 = getPercentile(values, 75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    bounds[col] = { q1, q3, iqr, lowerBound, upperBound, outlierCount: 0 };

    // Winsorizing 적용
    for (let i = 0; i < result.length; i++) {
      const val = result[i][col];
      if (val === null || typeof val !== 'number') continue;

      if (val < lowerBound) {
        log.push({
          type: 'outlier_lower',
          row: i,
          col,
          projectName: result[i]['사업명'] || `Row ${i}`,
          originalValue: val,
          newValue: lowerBound,
          bound: lowerBound,
        });
        result[i][col] = lowerBound;
        bounds[col].outlierCount++;
      } else if (val > upperBound) {
        log.push({
          type: 'outlier_upper',
          row: i,
          col,
          projectName: result[i]['사업명'] || `Row ${i}`,
          originalValue: val,
          newValue: upperBound,
          bound: upperBound,
        });
        result[i][col] = upperBound;
        bounds[col].outlierCount++;
      }
    }
  }

  const totalOutliers = log.length;
  const affectedCols = Object.values(bounds).filter(b => b.outlierCount > 0).length;
  console.log(`✅ 이상치 처리 완료: ${totalOutliers}건 Winsorizing (${affectedCols}개 컬럼)`);

  return { data: result, log, bounds };
}

/**
 * 특정 컬럼의 이상치 정보만 조회 (처리 없이)
 * @param {Object[]} data
 * @param {string} col
 * @returns {{ q1, q3, iqr, lowerBound, upperBound, outliers: Object[] }}
 */
export function detectOutliers(data, col) {
  const values = data
    .map((r, i) => ({ val: r[col], idx: i, name: r['사업명'] }))
    .filter(d => d.val !== null && typeof d.val === 'number');

  const sorted = values.map(d => d.val).sort((a, b) => a - b);
  if (sorted.length < 4) return null;

  const q1 = getPercentile(sorted, 25);
  const q3 = getPercentile(sorted, 75);
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;

  const outliers = values
    .filter(d => d.val < lowerBound || d.val > upperBound)
    .map(d => ({
      row: d.idx,
      projectName: d.name,
      value: d.val,
      direction: d.val < lowerBound ? 'lower' : 'upper',
      bound: d.val < lowerBound ? lowerBound : upperBound,
    }));

  return { q1, q3, iqr, lowerBound, upperBound, outliers };
}

/**
 * 백분위수 계산
 */
function getPercentile(sorted, p) {
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}
