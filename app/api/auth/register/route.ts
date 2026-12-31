import { NextResponse } from "next/server";
import { getPool } from "@/lib/server-db";
import { hashPassword, setSession } from "@/lib/server-auth";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin)
      return NextResponse.json(
        { error: "Origine de requête invalide." },
        { status: 403 },
      );
    const body = await request.json();
    const displayName =
      typeof body.displayName === "string"
        ? body.displayName.trim().slice(0, 100)
        : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (
      displayName.length < 2 ||
      displayName.length > 100 ||
      email.length > 320 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 10 ||
      password.length > 200
    ) {
      return NextResponse.json(
        {
          error:
            "Saisissez un nom, une adresse e-mail valide et un mot de passe de 10 caractères minimum.",
        },
        { status: 400 },
      );
    }
    const result = await getPool().query(
      "INSERT INTO app_users(email, display_name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, display_name",
      [email, displayName, await hashPassword(password)],
    );
    const row = result.rows[0];
    const user = {
      uid: row.id,
      email: row.email,
      displayName: row.display_name,
      emailVerified: true as const,
    };
    await setSession(user);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    )
      return NextResponse.json(
        { error: "Cette adresse e-mail est déjà utilisée." },
        { status: 409 },
      );
    console.error("Registration failed");
    return NextResponse.json(
      { error: "Impossible de créer le compte pour le moment." },
      { status: 500 },
    );
  }
}
