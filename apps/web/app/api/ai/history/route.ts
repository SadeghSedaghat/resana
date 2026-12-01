import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('ai:use');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId') || undefined;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const history = await dal.getAIGenerations(productId);
  return NextResponse.json({ history });
}
