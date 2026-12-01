import { NextRequest, NextResponse } from 'next/server';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';

// Mirrors POST https://auth.basalam.com/oauth/token
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tokenRes = basalamMockServer.exchangeToken({
      grant_type: String(body.grant_type || 'authorization_code'),
      client_id: String(body.client_id || ''),
      client_secret: String(body.client_secret || ''),
      redirect_uri: body.redirect_uri ? String(body.redirect_uri) : undefined,
      code: body.code ? String(body.code) : undefined,
      refresh_token: body.refresh_token ? String(body.refresh_token) : undefined,
    });

    return NextResponse.json(tokenRes, { status: 200 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json(
        { error: err.structured.message, error_description: err.structured.messageFa },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: 'server_error', error_description: err.message || 'Token error' },
      { status: 500 }
    );
  }
}
