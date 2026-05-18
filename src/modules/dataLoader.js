// ──────────────────────────────────────────────
// 데이터 로더 — CSV 파싱 및 타입 추론
// ──────────────────────────────────────────────
import Papa from 'papaparse';

const CSV_PATH = `${import.meta.env.BASE_URL}data/pbs_chungsa_db.csv`;

/**
 * CSV 파일을 로드하고 파싱
 * @returns {Promise<{rows: Object[], headers: string[]}>}
 */
export async function loadCSV() {
  const response = await fetch(CSV_PATH);
  if (!response.ok) {
    throw new Error(`CSV 로드 실패: ${response.status} ${response.statusText}`);
  }
  const csvText = await response.text();

  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false, // 수동 타입 변환 사용
      complete(results) {
        const headers = results.meta.fields || [];
        const rows = results.data.map((row, idx) => {
          const typed = { _index: idx };
          for (const key of headers) {
            typed[key] = parseValue(row[key], key);
          }
          return typed;
        });
        console.log(`✅ CSV 로드 완료: ${rows.length}행, ${headers.length}열`);
        resolve({ rows, headers });
      },
      error(err) {
        reject(new Error(`CSV 파싱 오류: ${err.message}`));
      },
    });
  });
}

/**
 * 문자열 값을 적절한 타입으로 변환
 */
function parseValue(val, key) {
  if (val === undefined || val === null || val === '') return null;
  const trimmed = String(val).trim();
  if (trimmed === '') return null;

  // 범주형으로 알려진 컬럼은 문자열 유지
  if (CATEGORICAL_COLUMNS.has(key)) return trimmed;

  // 숫자 변환 시도
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== '') return num;

  return trimmed;
}

// ── 컬럼 분류 정의 ──

/** 독립변수 중 범주형 컬럼 */
export const CATEGORICAL_COLUMNS = new Set([
  'X01_시설구분', 'X02_용도구분', 'X03_시설물유형', 'X04_신증축구분',
  'X05_위치시도', 'X06_위치동군구', 'X07_구조',
  'X23_지역구분', 'X24_철거공사여부', 'X25_지반구분', 'X26_흙막이공사여부',
  'X27_내진등급', 'X28_신재생에너지', 'X29_에너지효율등급',
  'X30_녹색건축인증', 'X31_BF인증', 'X32_건물외형',
  'X33_외부마감등급', 'X34_냉난방방식',
]);

/** 독립변수 중 연속형 컬럼 */
export const NUMERIC_COLUMNS = [
  'X08_지하층수', 'X09_지상층수', 'X10_총층수',
  'X11_연면적(M2)', 'X12_대지면적(M2)', 'X13_건축면적(M2)', 'X14_조경면적(M2)',
  'X15_건폐율(%)', 'X16_용적률(%)', 'X17_기준층층고(M)', 'X18_최고높이(M)',
  'X19_주차대수', 'X20_발주년', 'X21_발주월', 'X22_공사기간(일)',
];

/** 식별자 컬럼 */
export const ID_COLUMNS = ['사업명Code', '사업명'];

/** 기본 종속변수 */
export const DEFAULT_TARGET = 'Y001_총공사비';

/** 보조 컬럼 (공사비지수, 원공사비 등) */
export const AUX_COLUMNS = ['X35_공사비지수', 'X36_원공사비', 'X37_Cost_Index', 'X38_낙찰률'];

/** 종속변수 (Y) 컬럼 판별 */
export function isYColumn(colName) {
  return /^Y\d{3}_/.test(colName);
}

/** 독립변수 (X) 컬럼 판별 */
export function isXColumn(colName) {
  return /^X\d{2}_/.test(colName);
}

/**
 * 컬럼 메타데이터 자동 생성
 * @param {string[]} headers
 * @param {Object[]} rows
 */
export function buildColumnMeta(headers, rows) {
  const meta = {};

  for (const col of headers) {
    const values = rows.map(r => r[col]).filter(v => v !== null && v !== undefined);
    const isCat = CATEGORICAL_COLUMNS.has(col);
    const isNum = !isCat && values.length > 0 && values.every(v => typeof v === 'number');

    if (isCat) {
      const uniqueVals = [...new Set(values.map(String))].sort();
      meta[col] = {
        type: 'categorical',
        role: getColumnRole(col),
        uniqueValues: uniqueVals,
        count: values.length,
        missingCount: rows.length - values.length,
        missingRate: ((rows.length - values.length) / rows.length * 100).toFixed(1),
      };
    } else if (isNum) {
      const nums = values;
      nums.sort((a, b) => a - b);
      meta[col] = {
        type: 'numeric',
        role: getColumnRole(col),
        count: nums.length,
        missingCount: rows.length - nums.length,
        missingRate: ((rows.length - nums.length) / rows.length * 100).toFixed(1),
        min: nums[0],
        max: nums[nums.length - 1],
        mean: nums.reduce((s, v) => s + v, 0) / nums.length,
        median: getMedian(nums),
        std: getStd(nums),
        q1: getPercentile(nums, 25),
        q3: getPercentile(nums, 75),
      };
    } else {
      meta[col] = {
        type: 'mixed',
        role: getColumnRole(col),
        count: values.length,
        missingCount: rows.length - values.length,
        missingRate: ((rows.length - values.length) / rows.length * 100).toFixed(1),
      };
    }
  }

  return meta;
}

function getColumnRole(col) {
  if (ID_COLUMNS.includes(col)) return 'id';
  if (isXColumn(col)) return 'independent';
  if (col === DEFAULT_TARGET) return 'target';
  if (isYColumn(col)) return 'dependent_sub';
  if (AUX_COLUMNS.includes(col)) return 'auxiliary';
  return 'other';
}

function getMedian(sorted) {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function getPercentile(sorted, p) {
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function getStd(nums) {
  const mean = nums.reduce((s, v) => s + v, 0) / nums.length;
  const variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}
