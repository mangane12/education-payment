import 'server-only';

import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { getPool } from './server-db';

const scrypt = promisify(scryptCallback);
const COOKIE_NAME = 'carnet_session';
const SESSION_SECONDS = 60 * 60 * 24 * 7;
export type SessionUser = { uid: string; email: string; displayName: string; emailVerified: true };

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error('JWT_SECRET doit contenir au moins 32 caractères.');
  return value;
}

function sign(value: string) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}

async function createToken(user: SessionUser) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: user.uid, email: user.email, name: user.displayName, iat: now, exp: now + SESSION_SECONDS })).toString('base64url');
  const input = `${header}.${payload}`;
  return `${input}.${sign(input)}`;
}

function verifyToken(token: string): SessionUser | null {
  try {
    const [header, payload, signature, extra] = token.split('.');
    if (!header || !payload || !signature || extra) return null;
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString());
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (parsedHeader.alg !== 'HS256' || typeof data.sub !== 'string' || data.exp <= Date.now() / 1000) return null;
    const expected = Buffer.from(sign(`${header}.${payload}`));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    return { uid: data.sub, email: String(data.email), displayName: String(data.name), emailVerified: true };
  } catch {
    return null;
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `scrypt$${salt}$${derived.toString('base64url')}`;
}

export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, salt, hash] = encoded.split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scrypt(password, salt, expected.length) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function setSession(user: SessionUser) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, await createToken(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(COOKIE_NAME, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) return null;
  const result = await getPool().query('SELECT id, email, display_name FROM app_users WHERE id = $1', [user.uid]);
  const row = result.rows[0];
  return row ? { uid: row.id, email: row.email, displayName: row.display_name, emailVerified: true } : null;
}

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) throw new Error('UNAUTHENTICATED');
  return user;
}
