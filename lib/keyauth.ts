export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Bitte hier eintragen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Bitte hier eintragen
  version: "1.0",
};

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. Step: KeyAuth Init
    const initBody = [
      "type=init",
      `name=${encodeURIComponent(KEYAUTH_CONFIG.name)}`,
      `ownerid=${encodeURIComponent(KEYAUTH_CONFIG.ownerid)}`,
      `secret=${encodeURIComponent(KEYAUTH_CONFIG.secret)}`,
      `version=${encodeURIComponent(KEYAUTH_CONFIG.version)}`,
    ].join("&");

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: initBody,
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return {
        success: false,
        message: `Init fehlgeschlagen: ${initData.message || "Ungültige KeyAuth Daten"}`,
      };
    }

    // 2. Step: KeyAuth Login
    const loginBody = [
      "type=login",
      `username=${encodeURIComponent(username)}`,
      `pass=${encodeURIComponent(password)}`,
      `hwid=${encodeURIComponent(dummyHwid)}`,
      `sessionid=${encodeURIComponent(initData.sessionid || "")}`,
      `name=${encodeURIComponent(KEYAUTH_CONFIG.name)}`,
      `ownerid=${encodeURIComponent(KEYAUTH_CONFIG.ownerid)}`,
    ].join("&");

    const loginRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: loginBody,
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
      message: `Fehler: ${err?.message || "Unbekannter Fehler"}`,
    };
  }
}
