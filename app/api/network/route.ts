import os from 'node:os';
import { NextResponse } from 'next/server';
import { isLocalHostname } from '@/src/lib/auth-server.ts';

function isPrivateIpv4(address: string): boolean {
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(address)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(address)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(address)) return true;
  return false;
}

function getPortFromHost(rawHost: string | null): string {
  if (!rawHost) return '3000';
  const host = rawHost.split(',')[0]!.trim();
  if (host.startsWith('[')) {
    const closeIdx = host.indexOf(']');
    const rest = closeIdx >= 0 ? host.slice(closeIdx + 1) : '';
    const match = /^:(\d+)$/.exec(rest);
    return match ? match[1]! : '3000';
  }
  const colonIdx = host.lastIndexOf(':');
  if (colonIdx >= 0) {
    const port = host.slice(colonIdx + 1);
    if (/^\d+$/.test(port)) return port;
  }
  return '3000';
}

function rankAddress(addr: string): number {
  if (addr.startsWith('192.168.')) return 0;
  if (addr.startsWith('10.')) return 1;
  return 2;
}

export async function GET(req: Request) {
  if (process.env['NODE_ENV'] === 'production') {
    return NextResponse.json({ lanUrls: [] });
  }

  const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!isLocalHostname(hostHeader)) {
    return NextResponse.json({ lanUrls: [] });
  }

  const port = getPortFromHost(hostHeader);
  const interfaces = os.networkInterfaces();
  const ips = new Set<string>();

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.internal) continue;
      if (entry.family !== 'IPv4') continue;
      if (!isPrivateIpv4(entry.address)) continue;
      ips.add(entry.address);
    }
  }

  const sortedIps = Array.from(ips).sort((a, b) => rankAddress(a) - rankAddress(b));
  const lanUrls = sortedIps.map((ip) => `http://${ip}:${port}`);

  return NextResponse.json(
    { lanUrls },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
