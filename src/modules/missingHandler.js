// ──────────────────────────────────────────────
// 결측값 처리 모듈
// ──────────────────────────────────────────────
// - 연속형: 동일 시설용도(X02) 그룹의 연면적당 평균단가 × 해당 사업 연면적으로 역산
// - 범주형: 유사 규모·용도 그룹 내 최빈값으로 대체
// ──────────────────────────────────────────────

const USAGE_COL = 'X02_용도구분';
const AREA_COL = 'X11_연면적(M2)';

/**
 * 결측값 처리 실행
 * @param {Object[]} data - 원본 데이터 (복사본)
 * @param {Object} columnMeta - 컬럼 메타데이터
 * @returns {{ data: Object[], log: Object[] }} 처리된 데이터와 변경 로그
 */
export function handleMissingValues(data, columnMeta) {
  const log = [];
  const result = data.map(r => ({ ...r }));

  // 용도별 그룹 인덱스 생성
  const usageGroups = buildUsageGroups(result);

  for (const [col, meta] of Object.entries(columnMeta)) {
    if (meta.role !== 'independent' && col !== 'Y001_총공사비') continue;
    if (meta.missingCount === 0) continue;

    if (meta.type === 'numeric') {
      fillNumericMissing(result, col, usageGroups, log);
    } else if (meta.type === 'categorical') {
      fillCategoricalMissing(result, col, usageGroups, log);
    }
  }

  console.log(`✅ 결측값 처리 완료: ${log.length}건 대체`);
  return { data: result, log };
}

/**
 * 용도구분별 그룹 생성
 */
function buildUsageGroups(data) {
  const groups = {};
  for (let i = 0; i < data.length; i++) {
    const usage = data[i][USAGE_COL] || '__unknown__';
    if (!groups[usage]) groups[usage] = [];
    groups[usage].push(i);
  }
  return groups;
}

/**
 * 연속형 결측값 처리
 * 동일 용도그룹의 연면적당 평균단가로 역산
 */
function fillNumericMissing(data, col, usageGroups, log) {
  for (let i = 0; i < data.length; i++) {
    if (data[i][col] !== null) continue;

    const usage = data[i][USAGE_COL] || '__unknown__';
    const area = data[i][AREA_COL];
    const groupIndices = usageGroups[usage] || [];

    // 같은 용도 그룹에서 단가(col/연면적) 계산
    let fillValue = null;

    if (area !== null && area > 0 && groupIndices.length > 0) {
      const unitPrices = [];
      for (const idx of groupIndices) {
        const val = data[idx][col];
        const a = data[idx][AREA_COL];
        if (val !== null && a !== null && a > 0) {
          unitPrices.push(val / a);
        }
      }
      if (unitPrices.length > 0) {
        const avgUnitPrice = unitPrices.reduce((s, v) => s + v, 0) / unitPrices.length;
        fillValue = avgUnitPrice * area;
      }
    }

    // 폴백: 같은 용도 그룹 평균
    if (fillValue === null) {
      const groupVals = groupIndices
        .map(idx => data[idx][col])
        .filter(v => v !== null && typeof v === 'number');
      if (groupVals.length > 0) {
        fillValue = groupVals.reduce((s, v) => s + v, 0) / groupVals.length;
      }
    }

    // 최종 폴백: 전체 평균
    if (fillValue === null) {
      const allVals = data.map(r => r[col]).filter(v => v !== null && typeof v === 'number');
      if (allVals.length > 0) {
        fillValue = allVals.reduce((s, v) => s + v, 0) / allVals.length;
      }
    }

    if (fillValue !== null) {
      data[i][col] = fillValue;
      log.push({
        type: 'missing_numeric',
        row: i,
        col,
        projectName: data[i]['사업명'] || `Row ${i}`,
        method: '용도그룹 평균단가×연면적 역산',
        newValue: fillValue,
      });
    }
  }
}

/**
 * 범주형 결측값 처리
 * 유사 규모·용도 그룹 내 최빈값으로 대체
 */
function fillCategoricalMissing(data, col, usageGroups, log) {
  for (let i = 0; i < data.length; i++) {
    if (data[i][col] !== null) continue;

    const usage = data[i][USAGE_COL] || '__unknown__';
    const groupIndices = usageGroups[usage] || [];

    // 같은 용도 그룹 내 최빈값
    let fillValue = getModeFromIndices(data, col, groupIndices);

    // 폴백: 전체 최빈값
    if (fillValue === null) {
      fillValue = getModeFromIndices(data, col, data.map((_, idx) => idx));
    }

    if (fillValue !== null) {
      data[i][col] = fillValue;
      log.push({
        type: 'missing_categorical',
        row: i,
        col,
        projectName: data[i]['사업명'] || `Row ${i}`,
        method: '유사 그룹 내 최빈값',
        newValue: fillValue,
      });
    }
  }
}

/**
 * 특정 인덱스 집합에서 최빈값 계산
 */
function getModeFromIndices(data, col, indices) {
  const freq = {};
  for (const idx of indices) {
    const val = data[idx][col];
    if (val !== null && val !== undefined) {
      const key = String(val);
      freq[key] = (freq[key] || 0) + 1;
    }
  }
  let mode = null;
  let maxCount = 0;
  for (const [val, count] of Object.entries(freq)) {
    if (count > maxCount) {
      maxCount = count;
      mode = val;
    }
  }
  return mode;
}
