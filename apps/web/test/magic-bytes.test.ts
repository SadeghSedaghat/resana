import { describe, it, expect } from 'vitest';
import { validateImageMagicBytes } from '../src/lib/storage';
import { checkRateLimit } from '../src/lib/rate-limiter';

describe('Image Security: Magic Bytes & EXIF Validation', () => {
  it('accepts valid JPEG magic bytes (FF D8 FF)', () => {
    // Valid JPEG starts with FF D8 FF
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const res = validateImageMagicBytes(jpegBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe('image/jpeg');
  });

  it('accepts valid PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)', () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const res = validateImageMagicBytes(pngBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe('image/png');
  });

  it('accepts valid WebP magic bytes (RIFF .... WEBP)', () => {
    // 52 49 46 46 (RIFF), 4 bytes size, 57 45 42 50 (WEBP)
    const webpBuffer = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x20, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const res = validateImageMagicBytes(webpBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe('image/webp');
  });

  it('rejects disguised executable or text files', () => {
    // EXE header (MZ)
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
    const res = validateImageMagicBytes(exeBuffer);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('فرمت تصویر غیرمجاز است');
  });

  it('rejects files exceeding 5MB size cap', () => {
    const largeBuffer = Buffer.alloc(6 * 1024 * 1024); // 6MB
    largeBuffer[0] = 0xff;
    largeBuffer[1] = 0xd8;
    largeBuffer[2] = 0xff;

    const res = validateImageMagicBytes(largeBuffer);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('۵ مگابایت');
  });
});

describe('Security: Sliding Window Rate Limiter', () => {
  it('allows requests within limit and blocks when exceeded', () => {
    const id = 'test-seller-rate-limit';

    // 3 requests allowed in 10s
    const r1 = checkRateLimit(id, 3, 10);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(id, 3, 10);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(id, 3, 10);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    // 4th request exceeds limit
    const r4 = checkRateLimit(id, 3, 10);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfter).toBeGreaterThan(0);
  });
});
