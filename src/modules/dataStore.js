// ──────────────────────────────────────────────
// 데이터 스토어 — 싱글톤 패턴, 원본/전처리 데이터 관리
// ──────────────────────────────────────────────
import { loadCSV, buildColumnMeta, NUMERIC_COLUMNS, CATEGORICAL_COLUMNS, DEFAULT_TARGET, isXColumn, isYColumn } from './dataLoader.js';
import { runPreprocessing } from './preprocessor.js';

class DataStore {
  constructor() {
    /** @type {Object[]|null} 원본 데이터 */
    this.rawData = null;
    /** @type {Object[]|null} 전처리된 데이터 */
    this.processedData = null;
    /** @type {string[]} 전체 헤더 목록 */
    this.headers = [];
    /** @type {Object} 컬럼별 메타데이터 */
    this.columnMeta = {};
    /** @type {boolean} 초기화 완료 여부 */
    this.initialized = false;
    /** @type {Object|null} 전처리 로그 */
    this.preprocessLog = null;
    /** @type {Function[]} 데이터 변경 리스너 */
    this._listeners = [];
  }

  /**
   * CSV 로드 및 초기화
   */
  async init() {
    if (this.initialized) return;

    const { rows, headers } = await loadCSV();
    this.rawData = rows;
    this.processedData = rows.map(r => ({ ...r })); // deep copy
    this.headers = headers;
    this.columnMeta = buildColumnMeta(headers, rows);
    this.initialized = true;

    console.log(`✅ DataStore 초기화 완료`);
    console.log(`   - 총 ${rows.length}개 사업, ${headers.length}개 컬럼`);
    console.log(`   - 연속형: ${this.getNumericColumns().length}개`);
    console.log(`   - 범주형: ${this.getCategoricalColumns().length}개`);

    this._notify();
  }

  // ── 컬럼 분류 조회 ──

  /** 독립변수 (X) 컬럼 목록 */
  getIndependentColumns() {
    return this.headers.filter(h => isXColumn(h));
  }

  /** 연속형 독립변수 목록 */
  getNumericColumns() {
    return this.headers.filter(h => {
      const m = this.columnMeta[h];
      return m && m.type === 'numeric' && m.role === 'independent';
    });
  }

  /** 범주형 독립변수 목록 */
  getCategoricalColumns() {
    return this.headers.filter(h => {
      const m = this.columnMeta[h];
      return m && m.type === 'categorical' && m.role === 'independent';
    });
  }

  /** 종속변수 (Y) 컬럼 목록 */
  getDependentColumns() {
    return this.headers.filter(h => isYColumn(h));
  }

  /** 기본 종속변수 */
  getDefaultTarget() {
    return DEFAULT_TARGET;
  }

  // ── 데이터 접근 ──

  /**
   * 특정 컬럼의 유효한(non-null) 숫자 값 배열
   * @param {string} col 컬럼명
   * @param {Object[]} [data] 데이터 소스 (기본: processedData)
   * @returns {number[]}
   */
  getNumericValues(col, data) {
    const src = data || this.processedData;
    return src.map(r => r[col]).filter(v => v !== null && typeof v === 'number');
  }

  /**
   * 특정 컬럼의 유효한 값 배열 (타입 무관)
   * @param {string} col
   * @param {Object[]} [data]
   * @returns {any[]}
   */
  getValues(col, data) {
    const src = data || this.processedData;
    return src.map(r => r[col]).filter(v => v !== null && v !== undefined);
  }

  /**
   * 두 컬럼의 유효한 쌍 (둘 다 non-null인 행만)
   * @param {string} colX
   * @param {string} colY
   * @param {Object[]} [data]
   * @returns {{x: number[], y: number[]}}
   */
  getPairedValues(colX, colY, data) {
    const src = data || this.processedData;
    const x = [];
    const y = [];
    for (const row of src) {
      const vx = row[colX];
      const vy = row[colY];
      if (vx !== null && vy !== null && typeof vx === 'number' && typeof vy === 'number') {
        x.push(vx);
        y.push(vy);
      }
    }
    return { x, y };
  }

  /**
   * 범주형 컬럼 기준 그룹별 데이터 분리
   * @param {string} catCol 범주형 컬럼
   * @param {string} numCol 수치형 컬럼
   * @returns {Object<string, number[]>}
   */
  getGroupedValues(catCol, numCol, data) {
    const src = data || this.processedData;
    const groups = {};
    for (const row of src) {
      const cat = row[catCol];
      const num = row[numCol];
      if (cat !== null && num !== null && typeof num === 'number') {
        const key = String(cat);
        if (!groups[key]) groups[key] = [];
        groups[key].push(num);
      }
    }
    return groups;
  }

  /**
   * 필터 조건에 따라 데이터 필터링
   * @param {Object} filters - { 컬럼명: 값 또는 [min, max] }
   * @returns {Object[]}
   */
  filterData(filters) {
    return this.processedData.filter(row => {
      for (const [col, condition] of Object.entries(filters)) {
        const val = row[col];
        if (Array.isArray(condition)) {
          // 범위 필터 [min, max]
          if (val === null || val < condition[0] || val > condition[1]) return false;
        } else if (typeof condition === 'function') {
          if (!condition(val)) return false;
        } else {
          // 정확한 값 매칭
          if (val !== condition) return false;
        }
      }
      return true;
    });
  }

  /**
   * 전처리된 데이터를 업데이트
   * @param {Object[]} newData
   */
  updateProcessedData(newData) {
    this.processedData = newData;
    this.columnMeta = buildColumnMeta(this.headers, newData);
    this._notify();
  }

  /**
   * 전처리 파이프라인 실행 (결측값 + 이상치)
   */
  preprocess() {
    const rawMeta = buildColumnMeta(this.headers, this.rawData);
    const result = runPreprocessing(this.rawData, rawMeta);
    this.processedData = result.data;
    this.columnMeta = buildColumnMeta(this.headers, result.data);
    this.preprocessLog = result;
    this._notify();
    return result;
  }

  // ── 옵저버 패턴 ──

  onChange(fn) {
    this._listeners.push(fn);
    return () => {
      this._listeners = this._listeners.filter(f => f !== fn);
    };
  }

  _notify() {
    for (const fn of this._listeners) {
      try { fn(this); } catch (e) { console.error('DataStore listener error:', e); }
    }
  }
}

// 싱글톤 인스턴스
const store = new DataStore();
export default store;
