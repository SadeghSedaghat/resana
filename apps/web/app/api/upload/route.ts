import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { uploadImage } from '@/lib/storage';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function POST(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const rateCheck = checkRateLimit(`upload:${seller.id}`, 30, 60);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `تعداد درخواست‌های آپلود بیش از حد مجاز است. لطفاً ${rateCheck.retryAfter} ثانیه دیگر مجدداً تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'فایل تصویری ارسال نشده است.' }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم فایل نمی‌تواند بیشتر از ۵ مگابایت باشد.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadImage(buffer, file.name);

    return NextResponse.json({
      success: true,
      image: {
        key: uploaded.key,
        url: uploaded.url,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'خطا در بارگذاری تصویر' }, { status: 400 });
  }
}
