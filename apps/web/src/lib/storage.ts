import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export interface ImageValidationResult {
  valid: boolean;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  error?: string;
  sanitizedBuffer?: Buffer;
}

/**
 * Validates real image type using magic bytes (not just extension/content-type header).
 * Allowed types: JPEG, PNG, WebP.
 */
export function validateImageMagicBytes(buffer: Buffer): ImageValidationResult {
  if (buffer.length > MAX_FILE_SIZE) {
    return { valid: false, error: 'حجم تصویر نمی‌تواند بیش از ۵ مگابایت باشد.' };
  }

  if (buffer.length < 12) {
    return { valid: false, error: 'فرمت فایل معتبر نیست.' };
  }

  // Check JPEG (FF D8 FF)
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    const stripped = stripJpegExif(buffer);
    return { valid: true, mimeType: 'image/jpeg', sanitizedBuffer: stripped };
  }

  // Check PNG (89 50 4E 47 0D 0A 1A 0A)
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, mimeType: 'image/png', sanitizedBuffer: buffer };
  }

  // Check WebP (RIFF .... WEBP)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { valid: true, mimeType: 'image/webp', sanitizedBuffer: buffer };
  }

  return {
    valid: false,
    error: 'فرمت تصویر غیرمجاز است. تنها فرمت‌های JPEG، PNG و WebP پشتیبانی می‌شوند.',
  };
}

/**
 * Strips EXIF metadata segment (APP1 / FF E1) from JPEG buffer to prevent geo/privacy leaks
 */
function stripJpegExif(buffer: Buffer): Buffer {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return buffer;

  const chunks: Buffer[] = [buffer.subarray(0, 2)]; // Keep SOI (FF D8)
  let offset = 2;

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) break;

    const marker = buffer[offset + 1];

    // End of image or start of scan
    if (marker === 0xd9 || marker === 0xda) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const length = buffer.readUInt16BE(offset + 2);

    // Skip APP1 (FF E1 - Exif)
    if (marker === 0xe1) {
      offset += 2 + length;
      continue;
    }

    chunks.push(buffer.subarray(offset, offset + 2 + length));
    offset += 2 + length;
  }

  return Buffer.concat(chunks);
}

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9000';
    s3Client = new S3Client({
      endpoint,
      region: process.env.S3_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
        secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      },
      forcePathStyle: true,
    });
  }
  return s3Client;
}

/**
 * Upload sanitized image buffer to S3 / MinIO, or fallback to public/uploads directory.
 */
export async function uploadImage(buffer: Buffer, originalFilename: string): Promise<{ key: string; url: string }> {
  const validation = validateImageMagicBytes(buffer);
  if (!validation.valid || !validation.sanitizedBuffer) {
    throw new Error(validation.error || 'فایل تصویر نامعتبر است.');
  }

  const ext = validation.mimeType === 'image/jpeg' ? 'jpg' : validation.mimeType === 'image/png' ? 'png' : 'webp';
  const randomKey = `products/${crypto.randomBytes(16).toString('hex')}.${ext}`;
  const bucket = process.env.S3_BUCKET || 'resana-images';

  // Try S3 / MinIO upload
  try {
    const s3 = getS3Client();
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: randomKey,
        Body: validation.sanitizedBuffer,
        ContentType: validation.mimeType,
      })
    );

    const publicUrl = `${process.env.S3_ENDPOINT || 'http://localhost:9000'}/${bucket}/${randomKey}`;
    return { key: randomKey, url: publicUrl };
  } catch (err: any) {
    // Local filesystem fallback
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const localFilename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
    const localFilePath = path.join(uploadsDir, localFilename);
    fs.writeFileSync(localFilePath, validation.sanitizedBuffer);

    return {
      key: `local-${localFilename}`,
      url: `/uploads/${localFilename}`,
    };
  }
}
