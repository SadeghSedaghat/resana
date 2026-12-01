import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { connectChannelSchema, ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';

export async function GET() {
  const auth = await requireApiPermission('integrations:read');
  if (auth.errorResponse) return auth.errorResponse;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const accounts = await dal.getChannelAccounts();
  const accountsMap = new Map(accounts.map((a) => [a.channel, a]));

  const result = ALL_CHANNELS.map((ch) => {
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
  const auth = await requireApiPermission('integrations:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const { channel, apiKey, apiSecret, storeIdentifier } = connectChannelSchema.parse(body);

    const dal = createScopedDAL(auth.ctx.organizationId);
    const account = await dal.connectChannel(channel, {
      apiKey: apiKey || `mock-key-${channel}-${Date.now()}`,
      apiSecret: apiSecret || 'mock-secret',
      storeIdentifier: storeIdentifier || auth.ctx.organizationName,
      connectedAt: new Date().toISOString(),
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MARKETPLACE_CONNECT_DEMO',
      resource: 'MarketplaceConnection',
      resourceId: channel,
    });

    return NextResponse.json({
      success: true,
      message: `اتصال به ${CHANNELS[channel].nameFa} با موفقیت برقرار شد.`,
      channel: account.channel,
      status: account.status,
    });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در اتصال کانال' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiPermission('integrations:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const channel = searchParams.get('channel') as ChannelType;

  if (!channel || !ALL_CHANNELS.includes(channel)) {
    return NextResponse.json({ error: 'نام کانال نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(auth.ctx.organizationId);
  await dal.disconnectChannel(channel);
  await dal.addActivityLog({
    actorId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    action: 'MARKETPLACE_DISCONNECTED',
    resource: 'MarketplaceConnection',
    resourceId: channel,
  });

  return NextResponse.json({
    success: true,
    message: `ارتباط با ${CHANNELS[channel].nameFa} قطع شد.`,
  });
}
