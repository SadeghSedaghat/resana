/**
 * Persian text, digits, and Jalali date helpers.
 */

const LATIN_TO_PERSIAN_DIGITS: Record<string, string> = {
  '0': '۰',
  '1': '۱',
  '2': '۲',
  '3': '۳',
  '4': '۴',
  '5': '۵',
  '6': '۶',
  '7': '۷',
  '8': '۸',
  '9': '۹',
};

const PERSIAN_TO_LATIN_DIGITS: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function toPersianDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  return str.replace(/[0-9]/g, (digit) => LATIN_TO_PERSIAN_DIGITS[digit] || digit);
}

export function toLatinDigits(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[۰-۹٠-٩]/g, (digit) => PERSIAN_TO_LATIN_DIGITS[digit] || digit);
}

/**
 * Format a Date object or ISO string into a Jalali (Shamsi) date string with Persian numerals.
 */
export function formatJalaliDate(date: Date | string | number | null | undefined, includeTime: boolean = true): string {
  if (!date) return '—';
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '—';

  try {
    const options: Intl.DateTimeFormatOptions = {
      calendar: 'persian',
      numberingSystem: 'persian',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(includeTime
        ? {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }
        : {}),
    };

    return new Intl.DateTimeFormat('fa-IR', options).format(d);
  } catch {
    // Fallback if calendar 'persian' is not available in environment
    return d.toISOString();
  }
}

/**
 * Relative time in Persian (e.g. «چند ثانیه پیش»، «۲ دقیقه پیش»، «۱ ساعت پیش»)
 */
export function formatRelativeTime(date: Date | string | number | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '—';

  const diffMs = Date.now() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 10) return 'چند لحظه پیش';
  if (diffSec < 60) return `${toPersianDigits(diffSec)} ثانیه پیش`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toPersianDigits(diffMin)} دقیقه پیش`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toPersianDigits(diffHour)} ساعت پیش`;

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${toPersianDigits(diffDay)} روز پیش`;

  return formatJalaliDate(d, false);
}
