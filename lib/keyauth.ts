export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Bitte exakt aus KeyAuth kopieren
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Bitte exakt aus KeyAuth kopieren
  version: "1.0",
};

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    const dummyHwid = "WEB-" + Math.floor(Math.random() * 1000000);

    // 1. Step: KeyAuth Init via Browser Fetch
    const initParams = new URLSearchParams();
    initParams.append("type", "init");
    initParams.append("name", KEYAUTH_CONFIG.name);
    initParams.append("ownerid", KEYAUTH_CONFIG.ownerid);
    initParams.append("secret", KEYAUTH_CONFIG.secret);
    initParams.append("version", KEYAUTH_CONFIG.version);

    // Nutzung von corsproxy.io zur Umgehung von CORS & Cloudflare
    const initRes = await fetch("https://corsproxy.io/?" + encodeURIComponent("https://keyauth.win/api/1.2/"), {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: initParams.toString(),
    });

    const initData = await initRes.json();

    if (!initData.success) {
      return {
        success: false,
        message: `KeyAuth Init: ${initData.message || "Ungültige Anwendungsdaten"}`,
      };
    }

    // 2. Step: KeyAuth Login via Browser Fetch
    const loginParams = new URLSearchParams();
    loginParams.append("type", "login");
    loginParams.append("username", username);
    loginParams.append("pass", password);
    loginParams.append("hwid", dummyHwid);
    loginParams.append("sessionid", initData.sessionid);
    loginParams.append("name", KEYAUTH_CONFIG.name);
    loginParams.append("ownerid", KEYAUTH_CONFIG.ownerid);

    const loginRes = await fetch("https://corsproxy.io/?" + encodeURIComponent("https://keyauth.win/api/1.2/"), {
      method: "POST",
      headers: { 
        "Content-Type": "application/x-www-form-urlencoded" 
      },
      body: loginParams.toString(),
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
        message: `Login: ${loginData.message || "Benutzername oder Passwort falsch"}`,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Netzwerk-Fehler: ${err?.message || "Verbindung fehlgeschlagen"}`,
    };
  }
}
