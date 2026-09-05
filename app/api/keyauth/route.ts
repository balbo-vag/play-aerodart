import { NextResponse, NextRequest } from "next/server";

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Aus dem KeyAuth Dashboard eintragen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Aus dem KeyAuth Dashboard eintragen
  version: "1.0",
};

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "Zugangsdaten unvollständig" },
        { status: 400 }
      );
    }

    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // Browser Header simulieren, um Cloudflare-Blockaden auf Vercel zu umgehen
    const customHeaders = {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "application/json, text/plain, */*",
      "Accept-Language": "en-US,en;q=0.9",
    };

    // 1. Init Step
    const initBody = new URLSearchParams({
      type: "init",
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
      secret: KEYAUTH_CONFIG.secret,
      version: KEYAUTH_CONFIG.version,
    });

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: customHeaders,
      body: initBody.toString(),
      cache: "no-store",
    });

    const initText = await initRes.text();
    let initData;

    try {
      initData = JSON.parse(initText);
    } catch {
      return NextResponse.json(
        { success: false, message: `KeyAuth antwortet nicht mit JSON (Cloudflare Block). Text: ${initText.substring(0, 40)}` },
        { status: 500 }
      );
    }

    if (!initData.success) {
      return NextResponse.json(
        { success: false, message: `Init Fehler: ${initData.message}` },
        { status: 400 }
      );
    }

    // 2. Login Step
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
      headers: customHeaders,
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
        { success: false, message: `Login Fehler: ${loginData.message}` },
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
