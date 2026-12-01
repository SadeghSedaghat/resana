import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentSeller } from '@/lib/session';
import { BASALAM_OAUTH_CLIENT } from '@resana/adapters';
import { OAUTH_STATE_COOKIE, getRequestOrigin } from '@/lib/basalam-oauth';

// Step 1 of Basalam OAuth 2.0 Authorization Code Flow:
// Generates CSRF state, persists it in an HTTP-only cookie, and redirects to
// /basalam/accounts/sso?client_id=...&scope=...&redirect_uri=...&state=...
export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.redirect(new URL('/login', origin));
  }

  const returnToParam = req.nextUrl.searchParams.get('returnTo') || '/basalam';
  const returnTo = returnToParam.startsWith('/') ? returnToParam : '/basalam';

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${origin}/api/integrations/basalam/oauth/callback`;
  const scope = BASALAM_OAUTH_CLIENT.default_scopes.join(' ');

  const ssoUrl = new URL('/basalam/accounts/sso', origin);
  ssoUrl.searchParams.set('client_id', BASALAM_OAUTH_CLIENT.client_id);
  ssoUrl.searchParams.set('scope', scope);
  ssoUrl.searchParams.set('redirect_uri', redirectUri);
  ssoUrl.searchParams.set('state', state);

  const response = NextResponse.redirect(ssoUrl);
  response.cookies.set(
    OAUTH_STATE_COOKIE,
    JSON.stringify({
      state,
      returnTo,
      redirectUri,
      organizationId: seller.organizationId,
    }),
    {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    }
  );

  return response;
}
