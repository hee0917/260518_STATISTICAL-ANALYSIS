// ──────────────────────────────────────────────
// 유틸리티 — 숫자 및 통화 포맷터
// ──────────────────────────────────────────────

/**
 * 숫자를 천 단위 콤마 문자열로 변환
 * @param {number} num 
 * @param {number} [fractionDigits=0] 소수점 자릿수
 */
export function formatNumber(num, fractionDigits = 0) {
  if (num === null || num === undefined || isNaN(num)) return '-';
  return Number(num).toLocaleString('ko-KR', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  });
}

/**
 * 금액을 억원 단위로 변환 후 포맷팅
 * @param {number} amount 원 단위 금액
 * @param {number} [fractionDigits=1]
 */
export function formatCurrency(amount, fractionDigits = 1) {
  if (amount === null || amount === undefined || isNaN(amount)) return '-';
  const inBillion = amount / 100000000;
  return `${formatNumber(inBillion, fractionDigits)}억`;
}

/**
 * 단위 기호를 포함한 축약형 숫자 반환 (예: 1.2K, 3.4M)
 */
export function formatCompact(num) {
  if (num === null || num === undefined || isNaN(num)) return '-';
  return Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(num);
}
