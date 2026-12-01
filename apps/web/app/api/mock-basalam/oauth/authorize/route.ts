import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { basalamMockServer, BASALAM_OAUTH_CLIENT } from '@resana/adapters';
import { getRequestOrigin } from '@/lib/basalam-oauth';

export async function POST(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'ابتدا باید وارد حساب کاربری خود شوید.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const clientId = String(body.client_id || BASALAM_OAUTH_CLIENT.client_id);
    const redirectUri = String(body.redirect_uri || '');
    const scope = String(body.scope || BASALAM_OAUTH_CLIENT.default_scopes.join(' '));
    const state = String(body.state || '');
    const approved = body.approved !== false;

    if (!redirectUri) {
      return NextResponse.json({ error: 'redirect_uri الزامی است.' }, { status: 400 });
    }

    if (!approved) {
      const deniedUrl = new URL(redirectUri, origin);
      deniedUrl.searchParams.set('error', 'access_denied');
      if (state) deniedUrl.searchParams.set('state', state);
      return NextResponse.json({ approved: false, redirectUrl: deniedUrl.toString() });
    }

    const codeRecord = basalamMockServer.issueAuthorizationCode({
      clientId,
      redirectUri,
      scope,
      organizationId: seller.organizationId,
      userName: seller.name,
      userEmail: seller.email,
      organizationName: seller.organizationName || seller.storeName,
    });

    const callbackUrl = new URL(redirectUri, origin);
    callbackUrl.searchParams.set('code', codeRecord.code);
    if (state) callbackUrl.searchParams.set('state', state);

    return NextResponse.json({
      approved: true,
      code: codeRecord.code,
      state,
      redirectUrl: callbackUrl.toString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'خطا در صدور مجوز OAuth باسلام' },
      { status: 400 }
    );
  }
}
