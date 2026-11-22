import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'rasana-web',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    marketplaceMode: process.env.MARKETPLACE_MODE || 'mock',
  });
}
