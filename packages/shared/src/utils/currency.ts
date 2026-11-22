import { toPersianDigits } from './persian';

/**
 * Currency conversion and formatting utilities for Rasana.
 * Rasana canonical base currency is ALWAYS Toman (تومان) stored as an integer.
 */

export function tomanToRial(toman: number): number {
  if (typeof toman !== 'number' || isNaN(toman)) return 0;
  return Math.round(toman * 10);
}

export function rialToToman(rial: number): number {
  if (typeof rial !== 'number' || isNaN(rial)) return 0;
  return Math.floor(rial / 10);
}

export function tomanToBasalam(toman: number): number {
  return Math.round(toman);
}

export function tomanToDivar(toman: number): number {
  return Math.round(toman);
}

/**
 * Format a number as Persian digits with thousands separator.
 * e.g., 1250000 -> "۱,۲۵۰,۰۰۰ تومان"
 */
export function formatToman(toman: number, includeUnit: boolean = true): string {
  if (typeof toman !== 'number' || isNaN(toman)) return '۰';
  const formatted = new Intl.NumberFormat('fa-IR').format(toman);
  return includeUnit ? `${formatted} تومان` : formatted;
}

/**
 * Format a number in Rial with Persian digits.
 * e.g., 12500000 -> "۱۲,۵۰۰,۰۰۰ ریال"
 */
export function formatRial(rial: number, includeUnit: boolean = true): string {
  if (typeof rial !== 'number' || isNaN(rial)) return '۰';
  const formatted = new Intl.NumberFormat('fa-IR').format(rial);
  return includeUnit ? `${formatted} ریال` : formatted;
}
