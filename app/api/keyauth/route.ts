import { NextResponse, NextRequest } from "next/server";

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Bitte überprüfen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Bitte überprüfen
  version: "1.0",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "Bitte Benutzername und Passwort eingeben." },
        { status: 400 }
      );
    }

    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // KeyAuth 1.3 Web API Endpoint
    const apiUrl = `https://keyauth.win/api/1.3/?type=login&username=${encodeURIComponent(
      username
    )}&pass=${encodeURIComponent(password)}&hwid=${dummyHwid}&name=${encodeURIComponent(
      KEYAUTH_CONFIG.name
    )}&ownerid=${encodeURIComponent(KEYAUTH_CONFIG.ownerid)}`;

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "User-Agent": "AeroDart-WebClient/1.0",
      },
      cache: "no-store",
    });

    const textResponse = await response.text();
    let data;

    try {
      data = JSON.parse(textResponse);
    } catch {
      return NextResponse.json(
        { success: false, message: `KeyAuth antwortet nicht im JSON-Format: ${textResponse.substring(0, 100)}...` },
        { status: 500 }
      );
    }

    if (data.success) {
      return NextResponse.json({
        success: true,
        session: {
          sessionId: data.info?.sessionid || "web-session",
          username: data.info?.username || username,
          expiry: data.info?.subscriptions?.[0]?.expiry || "Aktiv",
          rank: data.info?.subscriptions?.[0]?.subscription || "Mitglied",
        },
      });
    } else {
      return NextResponse.json(
        { success: false, message: data.message || "Anmeldung fehlgeschlagen." },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `Server-Fehler: ${error?.message || "Verbindung abgebrochen"}` },
      { status: 500 }
    );
  }
}
