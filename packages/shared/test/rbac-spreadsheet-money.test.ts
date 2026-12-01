import { describe, it, expect } from 'vitest';
import {
  hasPermission,
  sumMoney,
  multiplyMoney,
  calculateAverageOrderValue,
  parseCsv,
  generateCsv,
  generateXlsx,
  parseXlsx,
  productImportRowSchema,
} from '../src';

describe('RBAC, Monetary Math, and CSV/XLSX Spreadsheet Utilities', () => {
  it('enforces RBAC permissions accurately across OWNER, ADMIN, OPERATOR, VIEWER', () => {
    expect(hasPermission('OWNER', 'org:manage')).toBe(true);
    expect(hasPermission('OWNER', 'members:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'org:manage')).toBe(false);
    expect(hasPermission('ADMIN', 'products:delete')).toBe(true);
    expect(hasPermission('OPERATOR', 'products:write')).toBe(true);
    expect(hasPermission('OPERATOR', 'products:delete')).toBe(false);
    expect(hasPermission('OPERATOR', 'integrations:manage')).toBe(false);
    expect(hasPermission('VIEWER', 'products:read')).toBe(true);
    expect(hasPermission('VIEWER', 'products:write')).toBe(false);
    expect(hasPermission('VIEWER', 'orders:write')).toBe(false);
    expect(hasPermission('VIEWER', 'ai:use')).toBe(false);
  });

  it('computes exact monetary totals without floating-point drift', () => {
    const line1 = multiplyMoney(4_250_000, 3);
    const line2 = multiplyMoney(290_000, 2);
    const total = sumMoney([line1, line2]);
    expect(total).toBe(13_330_000);
    expect(calculateAverageOrderValue(total, 2)).toBe(6_665_000);
    expect(calculateAverageOrderValue(0, 0)).toBe(0);
  });

  it('roundtrips Persian CSV with UTF-8 BOM and quoted commas', () => {
    const headers = ['sku', 'title', 'basePrice'];
    const rows = [
      { sku: 'RSN-1', title: 'ساعت هوشمند، مدل جدید', basePrice: 2500000 },
      { sku: 'RSN-2', title: 'کیف لپ‌تاپ چرمی', basePrice: 1200000 },
    ];
    const csv = generateCsv(headers, rows);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const parsed = parseCsv(csv);
    expect(parsed.headers).toEqual(headers);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].title).toBe('ساعت هوشمند، مدل جدید');
    expect(parsed.rows[1].basePrice).toBe('1200000');
  });

  it('roundtrips Persian XLSX workbook using built-in OOXML generator/parser', () => {
    const headers = ['sku', 'title', 'basePrice', 'inventoryQuantity'];
    const rows = [
      { sku: 'XLS-101', title: 'اسپرسوساز خانگی استیل', basePrice: 9800000, inventoryQuantity: 6 },
      { sku: 'XLS-102', title: 'ماگ سرامیکی فیروزه‌ای', basePrice: 290000, inventoryQuantity: 30 },
    ];

    const buf = generateXlsx(headers, rows, 'Products');
    expect(buf[0]).toBe(0x50); // ZIP 'P'
    expect(buf[1]).toBe(0x4b); // ZIP 'K'

    const parsed = parseXlsx(buf);
    expect(parsed.headers).toEqual(headers);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].sku).toBe('XLS-101');
    expect(parsed.rows[0].title).toBe('اسپرسوساز خانگی استیل');
    expect(parsed.rows[0].basePrice).toBe('9800000');
    expect(parsed.rows[1].inventoryQuantity).toBe('30');
  });

  it('rejects invalid product import rows via Zod', () => {
    const bad = productImportRowSchema.safeParse({
      sku: 'bad sku with spaces',
      title: 'ab',
      description: 'short',
      basePrice: -500,
      inventoryQuantity: -1,
    });
    expect(bad.success).toBe(false);
  });
});
