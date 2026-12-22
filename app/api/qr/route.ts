import { NextResponse } from 'next/server';
import QRCode from 'qrcode';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const text = url.searchParams.get('text') || '';
  if (!text || text.length > 512) {
    return NextResponse.json({ error: 'Invalid QR text.' }, { status: 400 });
  }

  try {
    const svg = await QRCode.toString(text, {
      type: 'svg',
      margin: 1,
      width: 240,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    });
    return new Response(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate QR code.' }, { status: 500 });
  }
}
