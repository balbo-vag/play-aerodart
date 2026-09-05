// KeyAuth API Configuration
export const KEYAUTH_CONFIG = {
  name: "AeroDart",          // Dein KeyAuth App Name
  ownerid: "6CJAFz0jP8", // Deine KeyAuth Owner ID
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Dein KeyAuth App Secret
  version: "1.0"
};

export interface KeyAuthSession {
  sessionId: string;
  username: string;
  expiry: string;
  rank: string;
}

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    // Generiere eine Platzhalter-HWID für Web-Clients, um den HWID-Fehler zu verhindern
    const dummyHwid = "WEB-" + Math.random().toString(36).substring(2, 15);

    // 1. KeyAuth API App Init
    const initFormData = new FormData();
    initFormData.append("type", "init");
    initFormData.append("name", KEYAUTH_CONFIG.name);
    initFormData.append("ownerid", KEYAUTH_CONFIG.ownerid);
    initFormData.append("secret", KEYAUTH_CONFIG.secret);
    initFormData.append("version", KEYAUTH_CONFIG.version);

    const initRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      body: initFormData,
    });

    const initData = await initRes.json();
    if (!initData.success) {
      return { success: false, message: initData.message || "KeyAuth App-Init fehlgeschlagen." };
    }

    // 2. Reine Benutzername & Passwort Authentifizierung
    const authFormData = new FormData();
    authFormData.append("type", "login");
    authFormData.append("username", username);
    authFormData.append("pass", password);
    authFormData.append("hwid", dummyHwid);
    authFormData.append("sessionid", initData.sessionid);
    authFormData.append("name", KEYAUTH_CONFIG.name);
    authFormData.append("ownerid", KEYAUTH_CONFIG.ownerid);

    const authRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      body: authFormData,
    });

    const authData = await authRes.json();

    if (authData.success) {
      return {
        success: true,
        session: {
          sessionId: initData.sessionid,
          username: authData.info?.username || username,
          expiry: authData.info?.subscriptions?.[0]?.expiry || "Unbegrenzt",
          rank: authData.info?.subscriptions?.[0]?.subscription || "Pro Access",
        },
      };
    } else {
      return { success: false, message: authData.message || "Anmeldung fehlgeschlagen." };
    }
  } catch (err) {
    return { success: false, message: "Verbindungsfehler zu KeyAuth." };
  }
}
