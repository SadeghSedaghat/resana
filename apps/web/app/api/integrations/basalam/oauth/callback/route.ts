import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL, ChannelType } from '@resana/db';
import {
  basalamMockServer,
  BASALAM_OAUTH_CLIENT,
  mockMarketplaceStore,
} from '@resana/adapters';
import { OAUTH_STATE_COOKIE, getRequestOrigin } from '@/lib/basalam-oauth';

// Step 2 & 3 of Basalam OAuth 2.0 Authorization Code Flow:
// Validates state (CSRF), exchanges authorization_code for Bearer access_token & refresh_token,
// fetches GET /v1/users/me, encrypts tokens with AES-256-GCM, and connects BASALAM.
export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.redirect(new URL('/login', origin));
  }

  const rawCookie = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  let saved: { state?: string; returnTo?: string; redirectUri?: string; organizationId?: string } = {};
  try {
    if (rawCookie) saved = JSON.parse(rawCookie);
  } catch {
    saved = {};
  }

  const returnTo = saved.returnTo && saved.returnTo.startsWith('/') ? saved.returnTo : '/basalam';
  const queryState = req.nextUrl.searchParams.get('state') || '';
  const errorParam = req.nextUrl.searchParams.get('error');
  const code = req.nextUrl.searchParams.get('code');

  const buildRedirect = (params: Record<string, string>) => {
    const target = new URL(returnTo, origin);
    Object.entries(params).forEach(([k, v]) => target.searchParams.set(k, v));
    const res = NextResponse.redirect(target);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  };

  if (errorParam) {
    return buildRedirect({ oauth_error: errorParam });
  }

  if (!saved.state || saved.state !== queryState || saved.organizationId !== seller.organizationId) {
    return buildRedirect({ oauth_error: 'invalid_state' });
  }

  if (!code) {
    return buildRedirect({ oauth_error: 'missing_code' });
  }

  try {
    // Exchange single-use authorization_code via SalamAPI OAuth token endpoint logic
    const tokenRes = basalamMockServer.exchangeToken({
      grant_type: 'authorization_code',
      client_id: BASALAM_OAUTH_CLIENT.client_id,
      client_secret: BASALAM_OAUTH_CLIENT.client_secret,
      redirect_uri: saved.redirectUri || `${origin}/api/integrations/basalam/oauth/callback`,
      code,
    });

    // Verify user & vendor profile via GET /v1/users/me
    const profile = basalamMockServer.getUsersMe(tokenRes.access_token);
    mockMarketplaceStore.setConnected('BASALAM', true);

    const dal = createScopedDAL(seller.organizationId);
    await dal.connectChannel(ChannelType.BASALAM, {
      oauth_flow: 'authorization_code',
      client_id: BASALAM_OAUTH_CLIENT.client_id,
      token_type: tokenRes.token_type,
      access_token: tokenRes.access_token,
      refresh_token: tokenRes.refresh_token,
      expires_in: tokenRes.expires_in,
      expires_at: new Date(Date.now() + tokenRes.expires_in * 1000).toISOString(),
      scope: tokenRes.scope,
      user_id: profile.id,
      vendor_id: profile.vendor.id,
      vendor_identifier: profile.vendor.identifier,
      vendor_title: profile.vendor.title,
      connectedAt: new Date().toISOString(),
    });

    await dal.addActivityLog({
      actorId: seller.userId,
      actorEmail: seller.email,
      action: 'MARKETPLACE_CONNECT_DEMO',
      resource: 'MarketplaceConnection',
      resourceId: 'BASALAM',
      metadata: {
        provider: 'BASALAM',
        vendorId: profile.vendor.id,
        oauthFlow: 'authorization_code',
        summary: `اتصال OAuth2 به غرفه #${profile.vendor.id} باسلام برقرار و توکن رمزنگاری شد`,
      },
    });

    return buildRedirect({
      oauth: 'connected',
      vendor_id: String(profile.vendor.id),
    });
  } catch (err: any) {
    return buildRedirect({
      oauth_error: err?.message || 'token_exchange_failed',
    });
  }
}
