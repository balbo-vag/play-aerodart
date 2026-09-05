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

    // Common Headers zur Vermeidung von Cloudflare-Blockaden
    const headers = {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "KeyAuth-Web-Client",
    };

    // 1. Schritt: Init Request
    const initBody = new URLSearchParams({
      type: "init",
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
      secret: KEYAUTH_CONFIG.secret,
      version: KEYAUTH_CONFIG.version,
    });

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers,
      body: initBody.toString(),
      cache: "no-store",
    });

    const initText = await initRes.text();
    let initData;

    try {
      initData = JSON.parse(initText);
    } catch {
      return NextResponse.json(
        { success: false, message: `KeyAuth Init-Fehler: Cloudflare blockiert Anfrage (${initText.substring(0, 30)}...)` },
        { status: 500 }
      );
    }

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `Init fehlgeschlagen: ${initData.message}` },
        { status: 400 }
      );
    }

    // 2. Schritt: Login Request
    const loginBody = new URLSearchParams({
      type: "login",
      username: username,
      pass: password,
      hwid: dummyHwid,
      sessionid: initData.sessionid,
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
    });

    const loginRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers,
      body: loginBody.toString(),
      cache: "no-store",
    });

    const loginData = await loginRes.json();

    if (loginData.success) {
      return NextResponse.json({
        success: true,
        session: {
          sessionId: initData.sessionid,
          username: loginData.info?.username || username,
          expiry: loginData.info?.subscriptions?.[0]?.expiry || "Aktiv",
          rank: loginData.info?.subscriptions?.[0]?.subscription || "Mitglied",
        },
      });
    } else {
      return NextResponse.json(
        { success: false, message: `Login fehlgeschlagen: ${loginData.message}` },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `Server-Fehler: ${error?.message || "Unbekannter Fehler"}` },
      { status: 500 }
    );
  }
}
