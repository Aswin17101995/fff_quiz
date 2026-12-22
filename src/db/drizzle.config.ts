import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const sqlHostRaw = process.env['SQL_HOST']?.trim();
const databaseUrl =
  process.env['DATABASE_URL']?.trim() ||
  (sqlHostRaw && /^postgres(?:ql)?:\/\//i.test(sqlHostRaw) ? sqlHostRaw : undefined);
const sqlHost = process.env['SQL_HOST'];
const sqlDbName = process.env['SQL_DB_NAME'];
const user = process.env['SQL_ADMIN_USER'];
const password = process.env['SQL_ADMIN_PASSWORD'];

const dbCredentials = (() => {
  if (databaseUrl) {
    return {
      url: databaseUrl,
      ssl: databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1') ? false : ('require' as const),
    };
  }
  if (!sqlHost) throw new Error('DATABASE_URL or SQL_HOST must be set in environment variables.');
  if (!sqlDbName) throw new Error('SQL_DB_NAME must be set in environment variables.');
  if (!user) throw new Error('SQL_ADMIN_USER must be set in environment variables.');
  if (!password) throw new Error('SQL_ADMIN_PASSWORD must be set in environment variables.');

  const isLocal = sqlHost === 'localhost' || sqlHost === '127.0.0.1' || sqlHost === '::1';
  return {
    host: sqlHost,
    user,
    password,
    database: sqlDbName,
    ssl: isLocal ? false : ('require' as const),
  };
})();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials,
  verbose: true,
});
