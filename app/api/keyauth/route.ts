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

    // 1. KeyAuth API App Init
    const initParams = new URLSearchParams();
    initParams.append("type", "init");
    initParams.append("name", KEYAUTH_CONFIG.name);
    initParams.append("ownerid", KEYAUTH_CONFIG.ownerid);
    initParams.append("secret", KEYAUTH_CONFIG.secret);
    initParams.append("version", KEYAUTH_CONFIG.version);

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: initParams.toString(),
      cache: "no-store",
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `KeyAuth Init-Fehler: ${initData.message || "Ungültige App-Daten"}` },
        { status: 400 }
      );
    }

    // 2. KeyAuth Login
    const authParams = new URLSearchParams();
    authParams.append("type", "login");
    authParams.append("username", username);
    authParams.append("pass", password);
    authParams.append("hwid", dummyHwid);
    authParams.append("sessionid", initData.sessionid);
    authParams.append("name", KEYAUTH_CONFIG.name);
    authParams.append("ownerid", KEYAUTH_CONFIG.ownerid);

    const authRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: authParams.toString(),
      cache: "no-store",
    });

    const authData = await authRes.json();

    if (authData.success) {
      return NextResponse.json({
        success: true,
        session: {
          sessionId: initData.sessionid,
          username: authData.info?.username || username,
          expiry: authData.info?.subscriptions?.[0]?.expiry || "Unbegrenzt",
          rank: authData.info?.subscriptions?.[0]?.subscription || "Pro Access",
        },
      });
    } else {
      return NextResponse.json(
        { success: false, message: `KeyAuth Login-Fehler: ${authData.message || "Zugangsdaten falsch"}` },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `API-Verbindung gescheitert: ${error?.message || "Unbekannter Fehler"}` },
      { status: 500 }
    );
  }
}
