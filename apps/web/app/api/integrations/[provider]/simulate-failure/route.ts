import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { ALL_CHANNELS, ChannelType } from '@resana/shared';
import { mockMarketplaceStore, SimulatedFailureMode } from '@resana/adapters';
import { circuitBreaker } from '@resana/worker';
import { createScopedDAL } from '@resana/db';
import { z } from 'zod';

const schema = z.object({
  mode: z.enum(['NONE', 'AUTH', 'RATE_LIMIT', 'NETWORK', 'VALIDATION']),
});

export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const auth = await requireApiPermission('integrations:manage', req);
  if (auth.errorResponse) return auth.errorResponse;

  const provider = params.provider.toUpperCase() as ChannelType;
  if (!ALL_CHANNELS.includes(provider)) {
    return NextResponse.json({ error: 'مارکت‌پلیس نامعتبر است.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { mode } = schema.parse(body);
    mockMarketplaceStore.setSimulatedFailure(provider, mode as SimulatedFailureMode);
    if (mode === 'NONE') {
      circuitBreaker.reset(provider);
    }

    const dal = createScopedDAL(auth.ctx.organizationId);
    await dal.addActivityLog({
      actorId: auth.ctx.userId,
      actorEmail: auth.ctx.email,
      action: 'MOCK_FAILURE_CONFIGURED',
      resource: 'MarketplaceConnection',
      resourceId: provider,
      metadata: { provider, simulatedFailureMode: mode },
    });

    return NextResponse.json({
      success: true,
      provider,
      simulatedFailureMode: mode,
      message:
        mode === 'NONE'
          ? `شبیه‌سازی خطا برای ${provider} غیرفعال شد.`
          : `شبیه‌سازی خطای ${mode} برای ${provider} فعال شد.`,
    });
  } catch {
    return NextResponse.json({ error: 'حالت خطای شبیه‌سازی نامعتبر است.' }, { status: 400 });
  }
}
