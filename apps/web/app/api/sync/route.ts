import { NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ListingStatus } from '@resana/db';
import { mockMarketplaceStore } from '@resana/adapters';

export async function GET() {
  const auth = await requireApiPermission('sync:read');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const dal = createScopedDAL(auth.ctx.organizationId);
    const [listings, jobs] = await Promise.all([dal.getAllListings(), dal.getAllSyncJobs()]);

    for (const item of listings) {
      if (item.status === 'PENDING_REVIEW' && item.channelListingId) {
        const mockListing = mockMarketplaceStore.getListing(item.channelListingId);
        if (mockListing && mockListing.status !== item.status) {
          await dal.upsertListing(item.productId, item.channel, {
            status: mockListing.status as ListingStatus,
            lastSyncedAt: new Date(),
            rejectionReason: mockListing.rejectionReason || null,
          });
          item.status = mockListing.status as ListingStatus;
          item.rejectionReason = mockListing.rejectionReason || null;
        }
      }
    }

    return NextResponse.json({ listings, jobs });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to retrieve sync listings', details: err.message }, { status: 500 });
  }
}
