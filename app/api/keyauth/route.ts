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

    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. KeyAuth API App Init
    const initParams = new URLSearchParams({
      type: "init",
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
      secret: KEYAUTH_CONFIG.secret,
      version: KEYAUTH_CONFIG.version,
    });

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      body: initParams.toString(),
      cache: "no-store",
    });

    const initText = await initRes.text();
    let initData;
    try {
      initData = JSON.parse(initText);
    } catch {
      return NextResponse.json(
        { success: false, message: `KeyAuth Server-Antwort ungültig: ${initText}` },
        { status: 500 }
      );
    }

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `Init Fehler: ${initData.message}` },
        { status: 400 }
      );
    }

    // 2. KeyAuth Login
    const authParams = new URLSearchParams({
      type: "login",
      username: username,
      pass: password,
      hwid: dummyHwid,
      sessionid: initData.sessionid,
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
    });

    const authRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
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
        { success: false, message: `Login Fehler: ${authData.message}` },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `System-Fehler: ${error?.message || "Unbekannt"}` },
      { status: 500 }
    );
  }
}
