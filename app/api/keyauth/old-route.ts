import { NextResponse, NextRequest } from "next/server";

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Hier deine Owner ID eintragen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Hier dein Secret eintragen
  version: "1.0",
};

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. Init
    const initBody = new URLSearchParams({
      type: "init",
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
      secret: KEYAUTH_CONFIG.secret,
      version: KEYAUTH_CONFIG.version,
    });

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: initBody.toString(),
      cache: "no-store",
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `KeyAuth Init: ${initData.message}` },
        { status: 400 }
      );
    }

    // 2. Login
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
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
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
        { success: false, message: `Login: ${loginData.message}` },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: `Server-Fehler: ${error?.message}` },
      { status: 500 }
    );
  }
}
