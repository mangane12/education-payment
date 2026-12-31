import { NextResponse } from 'next/server';
import { getPool } from '@/lib/server-db';
import { setSession, verifyPassword } from '@/lib/server-auth';

export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Origine de requête invalide.' }, { status: 403 });
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || email.length > 320 || !password || password.length > 200) return NextResponse.json({ error: 'Adresse e-mail ou mot de passe invalide.' }, { status: 400 });
    const result = await getPool().query('SELECT id, email, display_name, password_hash FROM app_users WHERE email = $1', [email]);
    const row = result.rows[0];
    if (!row || !(await verifyPassword(password, row.password_hash))) return NextResponse.json({ error: 'Adresse e-mail ou mot de passe invalide.' }, { status: 401 });
    const user = { uid: row.id, email: row.email, displayName: row.display_name, emailVerified: true as const };
    await setSession(user);
    return NextResponse.json({ user });
  } catch (error) {
    const meta =
      error instanceof Error
        ? {
            name: error.name,
            ...('code' in error && error.code ? { code: String(error.code) } : {}),
          }
        : { name: 'UnknownError' };
    console.error('Login failed', meta);
    return NextResponse.json({ error: 'Impossible de se connecter pour le moment.' }, { status: 500 });
  }
}
