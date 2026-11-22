import { describe, it, expect } from 'vitest';
import { tomanToRial, rialToToman, formatToman, formatRial } from '../src/utils/currency';
import { sanitizeText } from '../src/utils/sanitizer';

describe('Currency Conversion & Formatting', () => {
  it('converts Toman to Rial (multiply by 10)', () => {
    expect(tomanToRial(50000)).toBe(500000);
    expect(tomanToRial(1250000)).toBe(12500000);
    expect(tomanToRial(0)).toBe(0);
  });

  it('converts Rial to Toman (divide by 10)', () => {
    expect(rialToToman(500000)).toBe(50000);
    expect(rialToToman(12500000)).toBe(1250000);
  });

  it('formats numbers with Persian digits and labels', () => {
    const formattedToman = formatToman(1500000);
    expect(formattedToman).toContain('تومان');

    const formattedRial = formatRial(15000000);
    expect(formattedRial).toContain('ریال');
  });
});

describe('Sanitizer XSS Protection', () => {
  it('removes script tags and inline malicious code', () => {
    const malicious = '<script>alert("XSS")</script>سلام کاربر عزیز<img src=x onerror=alert(1)>';
    const clean = sanitizeText(malicious);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror');
    expect(clean).toContain('سلام کاربر عزیز');
  });

  it('strips HTML markup', () => {
    const html = '<p>این یک <strong>توضیح تستی</strong> برای محصول است.</p>';
    const clean = sanitizeText(html);
    expect(clean).toBe('این یک توضیح تستی برای محصول است.');
  });
});
