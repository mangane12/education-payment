import { NextResponse } from 'next/server';
import { clearSession, getSessionUser } from '@/lib/server-auth';

export async function GET() {
  try {
    return NextResponse.json({ user: await getSessionUser() });
  } catch (error) {
    const meta =
      error instanceof Error
        ? {
            name: error.name,
            ...('code' in error && error.code ? { code: String(error.code) } : {}),
          }
        : { name: 'UnknownError' };
    console.error('Session check failed', meta);
    return NextResponse.json(
      { error: 'Impossible de vérifier la session pour le moment.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
