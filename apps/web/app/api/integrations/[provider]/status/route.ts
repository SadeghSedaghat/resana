import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, SyncJobStatus, ListingStatus } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';
import { getChannelAdapter, mockMarketplaceStore } from '@resana/adapters';

export async function GET(_req: NextRequest, { params }: { params: { provider: string } }) {
  const auth = await requireApiPermission('integrations:read');
  if (auth.errorResponse) return auth.errorResponse;

  const provider = params.provider.toUpperCase() as ChannelType;
  if (!ALL_CHANNELS.includes(provider)) {
    return NextResponse.json({ error: 'مارکت‌پلیس نامعتبر است.' }, { status: 400 });
  }

  const dal = createScopedDAL(auth.ctx.organizationId);
  const [accounts, listings, jobs] = await Promise.all([
    dal.getChannelAccounts(),
    dal.getAllListings(),
    dal.getAllSyncJobs({ provider }),
  ]);

  const acc = accounts.find((a) => a.channel === provider);
  const adapter = getChannelAdapter(provider);
  const adapterStatus = await adapter.getConnectionStatus();

  return NextResponse.json({
    provider,
    nameFa: CHANNELS[provider].nameFa,
    isSimulated: CHANNELS[provider].isSimulated,
    status: acc?.status || 'DISCONNECTED',
    connectedAt: acc?.connectedAt || null,
    lastSyncedAt: acc?.lastSyncedAt || null,
    lastError: acc?.lastError || null,
    syncedProducts: listings.filter((l) => l.channel === provider && l.status === ListingStatus.LIVE).length,
    pendingJobs: jobs.filter((j) => j.status === SyncJobStatus.PENDING || j.status === SyncJobStatus.PROCESSING).length,
    failedJobs: jobs.filter((j) => j.status === SyncJobStatus.FAILED).length,
    adapterHealth: adapterStatus,
    simulatedFailureMode: mockMarketplaceStore.config.simulatedFailures[provider] || 'NONE',
  });
}
