import { NextRequest, NextResponse } from 'next/server';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';

// Mirrors Step 1 of SalamAPI product creation:
// POST https://openapi.basalam.com/v1/files (multipart/form-data, file_type=product.photo)
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const contentType = req.headers.get('content-type') || '';

    let fileName = 'product.jpg';
    let fileType = 'product.photo';
    let mimeType = 'image/jpeg';
    let size = 102400;
    let filePath = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      fileType = String(form.get('file_type') || 'product.photo');
      const fileEntry = form.get('file');
      if (fileEntry && typeof fileEntry !== 'string') {
        fileName = fileEntry.name || fileName;
        mimeType = fileEntry.type || mimeType;
        size = fileEntry.size || size;
      } else if (typeof form.get('file_url') === 'string') {
        filePath = String(form.get('file_url'));
      }
    } else {
      const json = await req.json();
      fileName = json.file_name || fileName;
      fileType = json.file_type || fileType;
      filePath = json.file_url || '';
      size = json.size || size;
    }

    const uploaded = basalamMockServer.uploadFile(authHeader, {
      fileName,
      fileType,
      mimeType,
      size,
      path: filePath || undefined,
    });

    return NextResponse.json(uploaded, { status: 200 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json(
        { error: err.structured.message, message: err.structured.messageFa },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: err.message || 'Upload error' }, { status: 400 });
  }
}
