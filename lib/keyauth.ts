export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Hier deine Owner ID aus dem Dashboard eintragen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Hier dein App Secret aus dem Dashboard eintragen
  version: "1.0",
};

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. Step: KeyAuth Init
    const initParams = new URLSearchParams({
      type: "init",
      name: KEYAUTH_CONFIG.name,
      ownerid: KEYAUTH_CONFIG.ownerid,
      secret: KEYAUTH_CONFIG.secret,
      version: KEYAUTH_CONFIG.version,
    });

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: initParams.toString(),
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return {
        success: false,
        message: `Init fehlgeschlagen: ${initData.message || "Ungültige KeyAuth Daten"}`,
      };
    }

    // 2. Step: KeyAuth Login
    const loginParams = new URLSearchParams({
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
      body: loginParams.toString(),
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
      return {
        success: false,
        message: `Login fehlgeschlagen: ${loginData.message || "Benutzername/Passwort falsch"}`,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Netzwerkfehler: ${err?.message || "Verbindung fehlgeschlagen"}`,
    };
  }
}
