import { NextRequest, NextResponse } from 'next/server';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';

// Mirrors GET https://openapi.basalam.com/v1/users/me (and core.basalam.com/v3/users/me)
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const profile = basalamMockServer.getUsersMe(authHeader);
    return NextResponse.json(profile, { status: 200 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json(
        { error: err.structured.message, message: err.structured.messageFa },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
