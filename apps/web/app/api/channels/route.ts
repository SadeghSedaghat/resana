import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { connectChannelSchema, CHANNELS, ChannelType } from '@resana/shared';

export async function GET() {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  const accounts = await dal.getChannelAccounts();

  const accountsMap = new Map(accounts.map((a) => [a.channel, a]));

  const result = (['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
    const acc = accountsMap.get(ch);
    const meta = CHANNELS[ch];
    return {
      channel: ch,
      nameFa: meta.nameFa,
      taglineFa: meta.taglineFa,
      isSimulated: meta.isSimulated,
      currency: meta.currency,
      features: meta.features,
      status: acc?.status || 'DISCONNECTED',
      connectedAt: acc?.connectedAt || null,
      updatedAt: acc?.updatedAt || null,
    };
  });

  return NextResponse.json({ channels: result });
}

export async function POST(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { channel, apiKey, apiSecret, storeIdentifier } = connectChannelSchema.parse(body);

    const dal = createScopedDAL(seller.id);
    const fakeCredentials = {
      apiKey: apiKey || `mock-key-${channel}-${Date.now()}`,
      apiSecret: apiSecret || 'mock-secret',
      storeIdentifier: storeIdentifier || seller.storeName || 'store-1',
      connectedAt: new Date().toISOString(),
    };

    const account = await dal.connectChannel(channel, fakeCredentials);

    return NextResponse.json({
      success: true,
      message: `اتصال به شبیه‌ساز ${CHANNELS[channel].nameFa} با موفقیت برقرار شد.`,
      channel: account.channel,
      status: account.status,
    });
  } catch (err: any) {
    if (err.errors) {
      console.error(`[Validation Error] POST /api/channels validation failed:`, err.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(' | '));
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    console.error(`[Server Error] POST /api/channels failed:`, err.message || err);
    return NextResponse.json({ error: err.message || 'خطا در اتصال کانال' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const channel = searchParams.get('channel') as ChannelType;

  if (!channel || !['DIGIKALA', 'BASALAM', 'DIVAR'].includes(channel)) {
    return NextResponse.json({ error: 'نام کانال نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(seller.id);
  await dal.disconnectChannel(channel);

  return NextResponse.json({
    success: true,
    message: `ارتباط با ${CHANNELS[channel].nameFa} قطع شد.`,
  });
}
