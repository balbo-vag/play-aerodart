export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Hier prüfen, dass keine Leerzeichen oder Platzhalter stehen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Hier prüfen, dass keine Leerzeichen oder Platzhalter stehen
  version: "1.0",
};

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. Step: KeyAuth Init
    const initDataBody = new URLSearchParams();
    initDataBody.append("type", "init");
    initDataBody.append("name", String(KEYAUTH_CONFIG.name || "").trim());
    initDataBody.append("ownerid", String(KEYAUTH_CONFIG.ownerid || "").trim());
    initDataBody.append("secret", String(KEYAUTH_CONFIG.secret || "").trim());
    initDataBody.append("version", String(KEYAUTH_CONFIG.version || "").trim());

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: initDataBody.toString(),
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return {
        success: false,
        message: `Init fehlgeschlagen: ${initData.message || "Ungültige Anwendungsdaten"}`,
      };
    }

    // 2. Step: KeyAuth Login
    const loginDataBody = new URLSearchParams();
    loginDataBody.append("type", "login");
    loginDataBody.append("username", String(username || "").trim());
    loginDataBody.append("pass", String(password || ""));
    loginDataBody.append("hwid", dummyHwid);
    loginDataBody.append("sessionid", String(initData.sessionid || ""));
    loginDataBody.append("name", String(KEYAUTH_CONFIG.name || "").trim());
    loginDataBody.append("ownerid", String(KEYAUTH_CONFIG.ownerid || "").trim());

    const loginRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: loginDataBody.toString(),
    });

    const loginData = await loginRes.json();

    if (loginData.success) {
      return {
        success: true,
        session: {
          sessionId: String(initData.sessionid),
          username: String(loginData.info?.username || username),
          expiry: String(loginData.info?.subscriptions?.[0]?.expiry || "Aktiv"),
          rank: String(loginData.info?.subscriptions?.[0]?.subscription || "Mitglied"),
        },
      };
    } else {
      return {
        success: false,
        message: `Login fehlgeschlagen: ${loginData.message || "Passwort oder Benutzername falsch"}`,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Fehler: ${err?.message || "Unbekannter Systemfehler"}`,
    };
  }
}
