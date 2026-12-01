/**
 * Exact monetary arithmetic utilities for Rasana.
 * All monetary amounts are stored as exact integer minor/base units (Toman)
 * or Decimal strings in SQL, avoiding IEEE-754 floating-point errors.
 */

export function parseMonetaryInt(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0;
    return Math.round(value);
  }
  const cleaned = String(value).replace(/,/g, '').trim();
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return 0;
  const [intPart] = cleaned.split('.');
  return Number.parseInt(intPart, 10) || 0;
}

export function addMoney(a: number, b: number): number {
  return Math.round(a) + Math.round(b);
}

export function sumMoney(amounts: number[]): number {
  let total = 0n;
  for (const amount of amounts) {
    total += BigInt(Math.round(amount || 0));
  }
  return Number(total);
}

export function multiplyMoney(unitPrice: number, quantity: number): number {
  const result = BigInt(Math.round(unitPrice || 0)) * BigInt(Math.round(quantity || 0));
  return Number(result);
}

export function calculateAverageOrderValue(totalRevenue: number, orderCount: number): number {
  if (orderCount <= 0) return 0;
  return Number(BigInt(Math.round(totalRevenue)) / BigInt(orderCount));
}

export function toDecimalString(amount: number): string {
  return `${Math.round(amount || 0)}.00`;
}
