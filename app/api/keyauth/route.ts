import { NextResponse } from "next/server";

// Trag hier deine KeyAuth-Daten ein:
const KEYAUTH_CONFIG = {
  name: "AeroDart",
  ownerid: "6CJAFz0jP8",
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d",
  version: "1.0",
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username, password } = body;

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
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `KeyAuth Init: ${initData.message || "Fehlgeschlagen"}` },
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
        { success: false, message: authData.message || "Benutzername oder Passwort falsch." },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `Server-Fehler: ${error.message || "Verbindung abgebrochen"}` },
      { status: 500 }
    );
  }
}
