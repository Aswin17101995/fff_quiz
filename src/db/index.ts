import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function isLocalHost(host?: string): boolean {
  return !host || host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

function buildPoolConfig() {
  const sqlHostRaw = process.env['SQL_HOST']?.trim();
  const rawUrl =
    process.env['DATABASE_URL']?.trim() ||
    (sqlHostRaw && /^postgres(?:ql)?:\/\//i.test(sqlHostRaw) ? sqlHostRaw : undefined);
  const sqlSsl = process.env['SQL_SSL']?.trim().toLowerCase();

  if (rawUrl) {
    let connectionString = rawUrl;
    let ssl: boolean | { rejectUnauthorized: boolean } | undefined;

    try {
      const parsed = new URL(rawUrl);
      const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();

      if (sqlSsl === 'false' || sslMode === 'disable') {
        ssl = false;
      } else if (sslMode === 'verify-full') {
        ssl = true;
      } else if (sqlSsl === 'true' || !isLocalHost(parsed.hostname)) {
        // Strip sslmode so pg v8 does not promote require/prefer to verify-full on Render internal self-signed certs
        if (sslMode) {
          parsed.searchParams.delete('sslmode');
          connectionString = parsed.toString();
        }
        ssl = { rejectUnauthorized: false };
      } else {
        ssl = false;
      }
    } catch {
      ssl = sqlSsl === 'false' ? false : { rejectUnauthorized: false };
    }

    return {
      connectionString,
      ssl,
      max: 10,
      connectionTimeoutMillis: 15000,
    };
  }

  const host = process.env['SQL_HOST'];
  const useSsl = sqlSsl === 'true' ? true : sqlSsl === 'false' ? false : !isLocalHost(host);

  return {
    host,
    user: process.env['SQL_USER'],
    password: process.env['SQL_PASSWORD'],
    database: process.env['SQL_DB_NAME'],
    port: process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
