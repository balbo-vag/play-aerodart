// KeyAuth API Configuration
export const KEYAUTH_CONFIG = {
  name: "AeroDart",          // Dein KeyAuth App Name
  ownerid: "6CJAFz0jP8", // Deine KeyAuth Owner ID
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Dein KeyAuth App Secret
  version: "1.0"
};

export interface KeyAuthSession {
  sessionId: string;
  userKey: string;
  expiry: string;
  rank: string;
}

// Authenticates license key against KeyAuth API
export async function authenticateKey(licenseKey: string): Promise<{ success: boolean; message?: string; session?: KeyAuthSession }> {
  try {
    // KeyAuth API Initialization Endpoint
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
      return { success: false, message: initData.message || "KeyAuth Initialisierung fehlgeschlagen." };
    }

    // KeyAuth License Verification Endpoint
    const licenseFormData = new FormData();
    licenseFormData.append("type", "license");
    licenseFormData.append("key", licenseKey);
    licenseFormData.append("sessionid", initData.sessionid);
    licenseFormData.append("name", KEYAUTH_CONFIG.name);
    licenseFormData.append("ownerid", KEYAUTH_CONFIG.ownerid);

    const licenseRes = await fetch("https://keyauth.win/api/1.2/", {
      method: "POST",
      body: licenseFormData,
    });

    const licenseData = await licenseRes.json();

    if (licenseData.success) {
      return {
        success: true,
        session: {
          sessionId: initData.sessionid,
          userKey: licenseKey,
          expiry: licenseData.info?.subscriptions?.[0]?.expiry || "Unbegrenzt",
          rank: licenseData.info?.subscriptions?.[0]?.subscription || "Pro-Tour License",
        }
      };
    } else {
      return { success: false, message: licenseData.message || "Ungültiger Lizenzschlüssel." };
    }
  } catch (err) {
    return { success: false, message: "Netzwerkfehler bei der Verifizierung." };
  }
}
