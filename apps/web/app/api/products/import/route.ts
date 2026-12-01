import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ImportJobStatus, ProductStatus } from '@resana/db';
import { parseCsv, parseXlsx, productImportRowSchema } from '@resana/shared';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5MB

const DEFAULT_FALLBACK_IMAGE = {
  key: 'imported-placeholder.png',
  url: '/uploads/0873b085849dd731af6a15b2d99ced4f.png',
  order: 0,
  isPrimary: true,
};

function mapRowWithColumnMapping(
  rawRow: Record<string, string>,
  mapping: Record<string, string>
): Record<string, unknown> {
  const getVal = (targetField: string, aliases: string[]): string => {
    const mappedCol = mapping[targetField];
    if (mappedCol && rawRow[mappedCol] !== undefined) return rawRow[mappedCol];
    if (rawRow[targetField] !== undefined) return rawRow[targetField];
    for (const a of aliases) {
      const foundKey = Object.keys(rawRow).find((k) => k.toLowerCase().trim() === a.toLowerCase());
      if (foundKey) return rawRow[foundKey];
    }
    return '';
  };

  const rawOriginalPrice = getVal('originalPrice', ['original_price', 'قیمت قبل از تخفیف']);
  const rawStatus = getVal('status', ['وضعیت']).toUpperCase();
  const validStatuses = ['DRAFT', 'ACTIVE', 'ARCHIVED', 'OUT_OF_STOCK'];

  return {
    sku: getVal('sku', ['کد کالا', 'شناسه کالا']),
    title: getVal('title', ['name', 'عنوان', 'نام محصول']),
    description: getVal('description', ['توضیحات', 'شرح']) || 'توضیحات وارد شده از طریق فایل اکسل/CSV محصول.',
    basePrice: getVal('basePrice', ['price', 'قیمت', 'قیمت پایه']),
    originalPrice: rawOriginalPrice ? rawOriginalPrice : null,
    inventoryQuantity: getVal('inventoryQuantity', ['inventory', 'stock', 'موجودی']) || '10',
    categoryId: getVal('categoryId', ['category', 'دسته‌بندی']) || 'cat-digital',
    status: validStatuses.includes(rawStatus) ? rawStatus : 'ACTIVE',
    imageUrl: getVal('imageUrl', ['image', 'تصویر']),
  };
}

export async function GET() {
  const auth = await requireApiPermission('products:read');
  if (auth.errorResponse) return auth.errorResponse;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const history = await dal.getImportJobs();
  return NextResponse.json({ history });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiPermission('products:import', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const action = String(formData.get('action') || 'preview'); // 'preview' | 'commit'
    const duplicateStrategy = String(formData.get('duplicateStrategy') || 'skip'); // 'skip' | 'update'
    const mappingRaw = formData.get('mapping') as string | null;
    const mapping: Record<string, string> = mappingRaw ? JSON.parse(mappingRaw) : {};

    if (!file) {
      return NextResponse.json({ error: 'فایل CSV یا Excel ارسال نشده است.' }, { status: 400 });
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return NextResponse.json({ error: 'حداکثر حجم مجاز فایل ۵ مگابایت است.' }, { status: 400 });
    }

    const lowerName = file.name.toLowerCase();
    const isCsv = lowerName.endsWith('.csv');
    const isXlsx = lowerName.endsWith('.xlsx');
    if (!isCsv && !isXlsx) {
      return NextResponse.json(
        { error: 'تنها فرمت‌های CSV و XLSX پشتیبانی می‌شوند.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let parsed: { headers: string[]; rows: Record<string, string>[] };
    if (isXlsx) {
      // Magic bytes check for ZIP/XLSX: PK\x03\x04
      if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
        return NextResponse.json({ error: 'امضای فایل XLSX نامعتبر است.' }, { status: 400 });
      }
      parsed = parseXlsx(buffer);
    } else {
      parsed = parseCsv(buffer.toString('utf8'));
    }

    if (parsed.rows.length === 0) {
      return NextResponse.json({ error: 'فایل فاقد ردیف داده معتبر است.' }, { status: 400 });
    }

    const dal = createScopedDAL(auth.ctx.organizationId);
    const existingProducts = await dal.getProducts();
    const existingBySku = new Map(existingProducts.map((p) => [p.sku.toLowerCase(), p]));
    const seenSkusInFile = new Set<string>();

    const previewRows: any[] = [];
    const errors: { row: number; sku?: string; message: string }[] = [];
    let validCount = 0;

    parsed.rows.forEach((rawRow, idx) => {
      const rowNumber = idx + 2; // 1-indexed + header
      const mapped = mapRowWithColumnMapping(rawRow, mapping);
      const validation = productImportRowSchema.safeParse(mapped);

      if (!validation.success) {
        const msg = validation.error.errors.map((e) => e.message).join(' | ');
        errors.push({ row: rowNumber, sku: String(mapped.sku || ''), message: msg });
        previewRows.push({ row: rowNumber, valid: false, error: msg, data: mapped });
        return;
      }

      const skuKey = validation.data.sku.toLowerCase();
      if (seenSkusInFile.has(skuKey)) {
        const msg = `کد SKU «${validation.data.sku}» در فایل تکراری است.`;
        errors.push({ row: rowNumber, sku: validation.data.sku, message: msg });
        previewRows.push({ row: rowNumber, valid: false, error: msg, data: validation.data });
        return;
      }
      seenSkusInFile.add(skuKey);

      const isDuplicateInDb = existingBySku.has(skuKey);
      if (isDuplicateInDb && duplicateStrategy === 'skip') {
        const msg = `کد SKU «${validation.data.sku}» از قبل در سازمان وجود دارد (رد شد).`;
        errors.push({ row: rowNumber, sku: validation.data.sku, message: msg });
        previewRows.push({
          row: rowNumber,
          valid: false,
          duplicate: true,
          error: msg,
          data: validation.data,
        });
        return;
      }

      validCount++;
      previewRows.push({
        row: rowNumber,
        valid: true,
        duplicate: isDuplicateInDb,
        willUpdate: isDuplicateInDb && duplicateStrategy === 'update',
        data: validation.data,
      });
    });

    if (action === 'preview') {
      return NextResponse.json({
        success: true,
        filename: file.name,
        format: isXlsx ? 'XLSX' : 'CSV',
        headers: parsed.headers,
        totalRows: parsed.rows.length,
        validRows: validCount,
        failedRows: errors.length,
        errors,
        preview: previewRows.slice(0, 50),
      });
    }

    // Commit valid rows only (invalid rows never silently enter the database!)
    let importedCount = 0;
    for (const item of previewRows) {
      if (!item.valid) continue;
      const d = item.data;
      const imageObj = d.imageUrl
        ? { key: `import-${d.sku}`, url: d.imageUrl, order: 0, isPrimary: true }
        : DEFAULT_FALLBACK_IMAGE;

      const existing = existingBySku.get(d.sku.toLowerCase());
      if (existing && duplicateStrategy === 'update') {
        await dal.updateProduct(existing.id, {
          title: d.title,
          description: d.description,
          basePrice: d.basePrice,
          originalPrice: d.originalPrice ?? null,
          inventoryQuantity: d.inventoryQuantity,
          categoryId: d.categoryId,
          status: d.status as ProductStatus,
        });
      } else if (!existing) {
        await dal.createProduct({
          sku: d.sku,
          title: d.title,
          description: d.description,
          basePrice: d.basePrice,
          originalPrice: d.originalPrice ?? null,
          inventoryQuantity: d.inventoryQuantity,
          categoryId: d.categoryId,
          status: d.status as ProductStatus,
          images: [imageObj],
        });
      }
      importedCount++;
    }

    const importJob = await dal.createImportJob({
      userId: auth.ctx.userId,
      filename: file.name,
      format: isXlsx ? 'XLSX' : 'CSV',
      status: importedCount > 0 ? ImportJobStatus.COMPLETED : ImportJobStatus.FAILED,
      totalRows: parsed.rows.length,
      validRows: validCount,
      importedRows: importedCount,
      failedRows: errors.length,
      errors,
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'PRODUCTS_IMPORTED',
      resource: 'ImportJob',
      resourceId: importJob.id,
      result: importedCount > 0 ? 'SUCCESS' : 'FAILURE',
      metadata: {
        filename: file.name,
        format: importJob.format,
        totalRows: importJob.totalRows,
        importedRows: importJob.importedRows,
        failedRows: importJob.failedRows,
      },
    });

    return NextResponse.json({
      success: true,
      importJob,
      message: `${importedCount} محصول با موفقیت وارد شد (${errors.length} ردیف دارای خطا رد شد).`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در پردازش فایل ورودی' }, { status: 400 });
  }
}
