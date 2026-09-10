import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { username } = await request.json();

    if (!username || username.length < 3) {
      return NextResponse.json(
        { available: false, message: "Benutzername zu kurz." },
        { status: 400 }
      );
    }

    // Hier kannst du später deine echte Datenbankabfrage einbauen (z.B. Prisma / Supabase / MongoDB)
    // Beispiel: const existingUser = await db.user.findUnique({ where: { username } });

    // Für den Moment prüfen wir gegen eine Liste oder erlauben es standardmäßig:
    const takenUsernames = ["admin", "aerodart", "support"];
    if (takenUsernames.includes(username.toLowerCase())) {
      return NextResponse.json({ available: false, message: "Dieser Benutzername ist bereits vergeben." });
    }

    return NextResponse.json({ available: true });
  } catch (error) {
    return NextResponse.json(
      { available: false, message: "Serverfehler bei der Überprüfung." },
      { status: 500 }
    );
  }
}
