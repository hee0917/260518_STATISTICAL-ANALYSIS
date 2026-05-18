// ──────────────────────────────────────────────
// 전처리 파이프라인 — 결측값 + 이상치 순차 처리
// ──────────────────────────────────────────────
import { handleMissingValues } from './missingHandler.js';
import { handleOutliers } from './outlierHandler.js';
import { buildColumnMeta } from './dataLoader.js';

/**
 * 전체 전처리 파이프라인 실행
 * @param {Object[]} rawData - 원본 데이터
 * @param {Object} columnMeta - 컬럼 메타데이터
 * @returns {Object} 전처리 결과
 */
export function runPreprocessing(rawData, columnMeta) {
  console.log('🔄 전처리 파이프라인 시작...');
  const startTime = performance.now();

  // Step 1: 결측값 처리
  const missing = handleMissingValues(rawData, columnMeta);

  // Step 2: 결측값 처리 후 메타 재계산
  const midMeta = buildColumnMeta(
    Object.keys(columnMeta),
    missing.data
  );

  // Step 3: 이상치 처리 (Winsorizing)
  const outlier = handleOutliers(missing.data, midMeta);

  const elapsed = (performance.now() - startTime).toFixed(0);
  console.log(`✅ 전처리 파이프라인 완료 (${elapsed}ms)`);
  console.log(`   - 결측값 대체: ${missing.log.length}건`);
  console.log(`   - 이상치 Winsorizing: ${outlier.log.length}건`);

  return {
    data: outlier.data,
    missingLog: missing.log,
    outlierLog: outlier.log,
    outlierBounds: outlier.bounds,
    summary: {
      missingFilled: missing.log.length,
      outliersWinsorized: outlier.log.length,
      elapsedMs: Number(elapsed),
    },
  };
}
