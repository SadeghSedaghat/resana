/**
 * Input sanitization utilities to prevent XSS and HTML injection.
 */

export function sanitizeText(input: string): string {
  if (!input) return '';

  return input
    // Remove script tags and contents
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove style tags and contents
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    // Remove all HTML tags
    .replace(/<[^>]+>/g, '')
    // Decode common entities safely or normalize whitespace
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Replace dangerous angle brackets if any left
    .replace(/[<>]/g, '')
    .trim();
}

/**
 * Normalizes Persian characters (e.g. Arabic Yeh/Kaf to Persian ی/ک)
 */
export function normalizePersian(input: string): string {
  if (!input) return '';
  return input
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u200B-\u200D\uFEFF]/g, ' ') // normalize invisible joiners to single space when necessary
    .trim();
}
