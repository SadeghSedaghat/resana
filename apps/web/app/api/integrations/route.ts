import { NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, SyncJobStatus, ListingStatus } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, ChannelType } from '@resana/shared';
import { mockMarketplaceStore } from '@resana/adapters';

export async function GET() {
  const auth = await requireApiPermission('integrations:read');
  if (auth.errorResponse) return auth.errorResponse;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const [accounts, listings, jobs] = await Promise.all([
    dal.getChannelAccounts(),
    dal.getAllListings(),
    dal.getAllSyncJobs(),
  ]);

  const accountsMap = new Map(accounts.map((a) => [a.channel, a]));

  const integrations = ALL_CHANNELS.map((provider: ChannelType) => {
    const acc = accountsMap.get(provider);
    const meta = CHANNELS[provider];
    const providerListings = listings.filter((l) => l.channel === provider);
    const providerJobs = jobs.filter((j) => j.provider === provider);
    const syncedProducts = providerListings.filter(
      (l) => l.status === ListingStatus.LIVE || l.status === ListingStatus.PENDING_REVIEW
    ).length;
    const pendingJobs = providerJobs.filter(
      (j) => j.status === SyncJobStatus.PENDING || j.status === SyncJobStatus.PROCESSING
    ).length;
    const failedJobs = providerJobs.filter((j) => j.status === SyncJobStatus.FAILED).length;
    const lastFailedJob = providerJobs.find((j) => j.status === SyncJobStatus.FAILED);

    return {
      provider,
      nameFa: meta.nameFa,
      nameEn: meta.nameEn,
      taglineFa: meta.taglineFa,
      isSimulated: meta.isSimulated,
      simulationLabelFa: meta.simulationLabelFa,
      currency: meta.currency,
      features: meta.features,
      status: acc?.status || 'DISCONNECTED',
      connectedAt: acc?.connectedAt || null,
      lastSyncedAt: acc?.lastSyncedAt || null,
      lastError: acc?.lastError || lastFailedJob?.errorMessage || null,
      syncedProducts,
      pendingJobs,
      failedJobs,
      simulatedFailureMode: mockMarketplaceStore.config.simulatedFailures[provider] || 'NONE',
    };
  });

  return NextResponse.json({ integrations });
}
