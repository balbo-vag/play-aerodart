"server-only";
"use server";

export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Bitte ersetzen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Bitte ersetzen
  version: "1.0",
};

export async function loginUser(formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { success: false, message: "Bitte Felder ausfüllen." };
  }

  try {
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "KeyAuth-Python-Wrapper", 
      },
      body: new URLSearchParams({
        type: "init",
        name: KEYAUTH_CONFIG.name,
        ownerid: KEYAUTH_CONFIG.ownerid,
        secret: KEYAUTH_CONFIG.secret,
        version: KEYAUTH_CONFIG.version,
      }),
      cache: "no-store",
    });

    const initText = await initRes.text();
    let initData;

    try {
      initData = JSON.parse(initText);
    } catch {
      return { 
        success: false, 
        message: `Cloudflare-Sperre. Server-Antwort: ${initText.substring(0, 60)}` 
      };
    }

    if (!initData.success) {
      return { success: false, message: `KeyAuth: ${initData.message}` };
    }

    const loginRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "KeyAuth-Python-Wrapper",
      },
      body: new URLSearchParams({
        type: "login",
        username,
        pass: password,
        hwid: dummyHwid,
        sessionid: initData.sessionid,
        name: KEYAUTH_CONFIG.name,
        ownerid: KEYAUTH_CONFIG.ownerid,
      }),
      cache: "no-store",
    });

    const loginData = await loginRes.json();

    if (loginData.success) {
      return {
        success: true,
        session: {
          sessionId: initData.sessionid,
          username: loginData.info?.username || username,
          expiry: loginData.info?.subscriptions?.[0]?.expiry || "Aktiv",
          rank: loginData.info?.subscriptions?.[0]?.subscription || "Mitglied",
        },
      };
    } else {
      return { success: false, message: loginData.message || "Anmeldung fehlgeschlagen." };
    }
  } catch (error: any) {
    return { success: false, message: `System-Fehler: ${error?.message}` };
  }
}
