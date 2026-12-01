import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';
import { getChannelAdapter, normalizeProviderError } from '@resana/adapters';

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const auth = await requireApiPermission('integrations:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  const provider = params.provider.toUpperCase() as ChannelType;
  if (!ALL_CHANNELS.includes(provider)) {
    return NextResponse.json({ error: 'مارکت‌پلیس نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(auth.ctx.organizationId);
  try {
    const adapter = getChannelAdapter(provider);
    const authRes = await adapter.connect({
      mode: CHANNELS[provider].isSimulated ? 'DEMO_MOCK' : 'MANUAL',
      organizationId: auth.ctx.organizationId,
      organizationName: auth.ctx.organizationName,
      userName: auth.ctx.name,
      userEmail: auth.ctx.email,
    });

    const account = await dal.connectChannel(provider, {
      oauth_flow: provider === 'BASALAM' ? 'authorization_code' : 'DEMO_MOCK',
      token_type: 'Bearer',
      access_token: authRes.token || `demo-${provider.toLowerCase()}`,
      refresh_token: authRes.refreshToken || null,
      expires_in: authRes.expiresIn || 2592000,
      expires_at: new Date(Date.now() + (authRes.expiresIn || 2592000) * 1000).toISOString(),
      connectedAt: new Date().toISOString(),
    });

    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MARKETPLACE_CONNECT_DEMO',
      resource: 'MarketplaceConnection',
      resourceId: provider,
      metadata: { provider, isSimulated: CHANNELS[provider].isSimulated },
    });

    return NextResponse.json({
      success: true,
      provider,
      status: account.status,
      isSimulated: CHANNELS[provider].isSimulated,
      message: CHANNELS[provider].isSimulated
        ? `اتصال آزمایشی (Demo / Mock) به ${CHANNELS[provider].nameFa} فعال شد.`
        : `فروشگاه دستی ${CHANNELS[provider].nameFa} فعال شد.`,
    });
  } catch (err) {
    const normalized = normalizeProviderError(err, provider);
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MARKETPLACE_CONNECT_DEMO',
      resource: 'MarketplaceConnection',
      resourceId: provider,
      result: 'FAILURE',
      metadata: { code: normalized.code, message: normalized.messageFa },
    });
    return NextResponse.json(
      { error: normalized.messageFa, structuredError: normalized },
      { status: normalized.httpStatus || 502 }
    );
  }
}
