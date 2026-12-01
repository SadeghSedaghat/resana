import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';
import { getChannelAdapter, basalamMockServer } from '@resana/adapters';

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const auth = await requireApiPermission('integrations:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  const provider = params.provider.toUpperCase() as ChannelType;
  if (!ALL_CHANNELS.includes(provider)) {
    return NextResponse.json({ error: 'مارکت‌پلیس نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(auth.ctx.organizationId);
  await getChannelAdapter(provider).disconnect();
  if (provider === 'BASALAM') {
    basalamMockServer.revokeOrgSession(auth.ctx.organizationId);
  }
  await dal.disconnectChannel(provider);

  await dal.addActivityLog({
    actorId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    action: 'MARKETPLACE_DISCONNECTED',
    resource: 'MarketplaceConnection',
    resourceId: provider,
  });

  return NextResponse.json({
    success: true,
    provider,
    status: 'DISCONNECTED',
    message: `اتصال ${CHANNELS[provider].nameFa} قطع شد.`,
  });
}
