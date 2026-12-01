import { NextRequest } from 'next/server';

export const OAUTH_STATE_COOKIE = 'rasana_basalam_oauth_state';

/**
 * Resolve external request origin consistently across redirects so localhost vs 127.0.0.1
 * cookies and OAuth redirect_uri values stay on the exact same origin.
 */
export function getRequestOrigin(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '') || 'http';
  return host ? `${proto}://${host}` : req.nextUrl.origin;
}
