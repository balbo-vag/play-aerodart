"use client";

import { useState } from "react";

const KEYAUTH_CONFIG = {
  name: "Aerodart",
  ownerid: "6CJAFz0jP8", // Bitte hier eintragen
  secret: "0a66de06c92d4c362466e23dfe8fe4296d81ca544e259b8f89636a9e8a79818d", // Bitte hier eintragen
  version: "1.0",
};

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;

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

      const initRes = await fetch("/keyauth-api", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: initBody,
      });

      const initData = await initRes.json();

      if (!initData.success) {
        setLoading(false);
        setError(`Init-Fehler: ${initData.message || "Ungültige KeyAuth-Daten"}`);
        return;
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

      const loginRes = await fetch("/keyauth-api", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: loginBody,
      });

      const loginData = await loginRes.json();

      setLoading(false);

      if (loginData.success) {
        alert(`Willkommen zurück, ${loginData.info?.username || username}!`);
      } else {
        setError(loginData.message || "Anmeldung fehlgeschlagen.");
      }
    } catch (err: any) {
      setLoading(false);
      setError(`Netzwerk-Fehler: ${err?.message || "Verbindung fehlgeschlagen"}`);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: "#0B0E14",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "sans-serif",
      color: "#FFFFFF",
      padding: "20px"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "400px",
        backgroundColor: "#131822",
        borderRadius: "16px",
        border: "1px solid rgba(255, 255, 255, 0.05)",
        padding: "32px",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
        textAlign: "center"
      }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "900", fontStyle: "italic", letterSpacing: "2px", margin: 0 }}>
            AERODART
          </h1>
          <p style={{ fontSize: "10px", color: "#6B7280", letterSpacing: "2px", fontWeight: "600", marginTop: "4px", textTransform: "uppercase" }}>
            KeyAuth Access Terminal
          </p>
        </div>

        {error && (
          <div style={{
            marginBottom: "20px",
            padding: "12px",
            borderRadius: "10px",
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            color: "#FCA5A5",
            fontSize: "12px",
            textAlign: "center"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ textAlign: "left" }}>
            <label style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "#9CA3AF", letterSpacing: "1px", marginBottom: "6px", textTransform: "uppercase" }}>
              Benutzername
            </label>
            <input
              type="text"
              name="username"
              placeholder="Benutzername eingeben"
              required
              style={{
                width: "100%",
                backgroundColor: "#1C2333",
                border: "1px solid rgba(255, 255, 255, 0.05)",
                borderRadius: "10px",
                padding: "12px 16px",
                fontSize: "14px",
                color: "#FFFFFF",
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          <div style={{ textAlign: "left" }}>
            <label style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "#9CA3AF", letterSpacing: "1px", marginBottom: "6px", textTransform: "uppercase" }}>
              Passwort
            </label>
            <input
              type="password"
              name="password"
              placeholder="Passwort eingeben"
              required
              style={{
                width: "100%",
                backgroundColor: "#1C2333",
                border: "1px solid rgba(255, 255, 255, 0.05)",
                borderRadius: "10px",
                padding: "12px 16px",
                fontSize: "14px",
                color: "#FFFFFF",
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              marginTop: "8px",
              backgroundColor: "#4ADE80",
              color: "#0B0E14",
              fontWeight: "700",
              fontSize: "12px",
              letterSpacing: "1px",
              padding: "14px",
              borderRadius: "10px",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
              textTransform: "uppercase"
            }}
          >
            {loading ? "PRÜFE..." : "ANMELDEN & SPIELEN"}
          </button>
        </form>

        <p style={{ marginTop: "24px", fontSize: "12px", color: "#6B7280", margin: "24px 0 0 0" }}>
          Noch keinen Account?{" "}
          <a href="https://aerodart.de" style={{ color: "#D1D5DB", textDecoration: "underline" }}>
            Auf aerodart.de registrieren
          </a>
        </p>
      </div>
    </div>
  );
}
