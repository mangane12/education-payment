import 'server-only';

import { X509Certificate } from 'node:crypto';
import { Pool, type PoolClient, type PoolConfig } from 'pg';

const globalForPg = globalThis as unknown as { pgPool?: Pool };

function resolvePoolMax(): number {
  const raw = process.env.DATABASE_POOL_MAX;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) {
      return parsed;
    }
  }
  return process.env.NODE_ENV === 'production' ? 5 : 10;
}

function normalizeSslCa(rawCa: string): string {
  const unescaped = rawCa.replace(/\\n/g, '\n').trim();
  if (unescaped.includes('-----BEGIN')) {
    return unescaped;
  }

  const compact = unescaped.replace(/\s+/g, '');
  const decodedText = Buffer.from(compact, 'base64').toString('utf8').trim();
  if (decodedText.includes('-----BEGIN')) {
    return decodedText;
  }

  // Corps base64 du certificat sans en-têtes BEGIN/END : on le ré-encapsule en PEM.
  const lines = compact.match(/.{1,64}/g) ?? [compact];
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----\n`;
}

function resolveSslConfig(): PoolConfig['ssl'] {
  if (process.env.DATABASE_SSL !== 'true') {
    return undefined;
  }

  const rawCa = process.env.DATABASE_SSL_CA?.trim();
  if (!rawCa) {
    return { rejectUnauthorized: true };
  }

  const ca = normalizeSslCa(rawCa);
  try {
    // Vérifie que le certificat est bien parseable avant la connexion TLS.
    new X509Certificate(ca);
  } catch {
    console.error('DATABASE_SSL_CA invalide : impossible de parser le certificat X.509.');
  }

  return {
    rejectUnauthorized: true,
    ca,
  };
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL est manquante dans la configuration serveur.');
  }

  const instance = new Pool({
    connectionString,
    ssl: resolveSslConfig(),
    max: resolvePoolMax(),
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });

  instance.on('error', (error) => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    console.error('PostgreSQL pool error', {
      name: error.name,
      ...(code ? { code } : {}),
    });
  });

  return instance;
}

export function getPool(): Pool {
  if (!globalForPg.pgPool) {
    globalForPg.pgPool = createPool();
  }
  return globalForPg.pgPool;
}

export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Preserve the original error if the connection was dropped before rollback.
    }
    throw error;
  } finally {
    client.release();
  }
}
