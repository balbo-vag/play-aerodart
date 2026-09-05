"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { authenticateKey } from "@/lib/keyauth";

export default function LoginPage() {
  const [licenseKey, setLicenseKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await authenticateKey(licenseKey);

    if (result.success && result.session) {
      localStorage.setItem("aerodart_key", JSON.stringify(result.session));
      router.push("/dashboard");
    } else {
      setError(result.message || "Anmeldung fehlgeschlagen.");
      setLoading(false);
    }
  };

  return (
    <main style={styles.wrapper}>
      <div style={styles.glow} />

      <div style={styles.card}>
        <div style={styles.header}>
          <img src="/logo.png" alt="AeroDart Logo" style={styles.logo} />
          <h1 style={styles.title}>AERODART</h1>
          <p style={styles.subtitle}>KeyAuth Access Terminal</p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleLogin} style={styles.form}>
          <div>
            <label style={styles.label}>Lizenzschlüssel (KeyAuth)</label>
            <input
              type="text"
              required
              placeholder="AERO-XXXX-XXXX-XXXX"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? "Verifiziere Key..." : "Zugang Verifizieren"}
          </button>
        </form>

        <div style={styles.footer}>
          Noch keinen Lizenzschlüssel?{" "}
          <a href="https://aerodart.de" style={styles.link}>
            Auf aerodart.de erwerben
          </a>
        </div>
      </div>
    </main>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  wrapper: {
    width: "100vw",
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    backgroundColor: "#020617",
  },
  glow: {
    position: "absolute",
    width: "500px",
    height: "500px",
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderRadius: "50%",
    filter: "blur(90px)",
    pointerEvents: "none",
  },
  card: {
    position: "relative",
    zIndex: 10,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    border: "1px solid #1e293b",
    borderRadius: "24px",
    padding: "40px",
    width: "90%",
    maxWidth: "420px",
    boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
    backdropFilter: "blur(16px)",
    textAlign: "center",
  },
  header: {
    marginBottom: "28px",
  },
  logo: {
    height: "44px",
    width: "auto",
    marginBottom: "14px",
    objectFit: "contain",
  },
  title: {
    fontSize: "22px",
    fontWeight: "bold",
    letterSpacing: "3px",
    color: "#ffffff",
    margin: "0 0 6px 0",
  },
  subtitle: {
    fontSize: "11px",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    margin: 0,
    fontWeight: 500,
  },
  error: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.2)",
    color: "#f87171",
    padding: "10px",
    borderRadius: "12px",
    fontSize: "12px",
    marginBottom: "20px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    textAlign: "left",
  },
  label: {
    display: "block",
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "1px",
    color: "#94a3b8",
    fontWeight: 600,
    marginBottom: "8px",
  },
  input: {
    backgroundColor: "#020617",
    border: "1px solid #334155",
    borderRadius: "12px",
    color: "#ffffff",
    padding: "14px",
    fontSize: "13px",
    textAlign: "center",
    letterSpacing: "2px",
    fontFamily: "monospace",
    width: "100%",
    outline: "none",
  },
  button: {
    backgroundColor: "#10b981",
    color: "#020617",
    fontWeight: "bold",
    padding: "14px",
    fontSize: "12px",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    width: "100%",
    boxShadow: "0 10px 15px -3px rgba(16, 185, 129, 0.2)",
  },
  footer: {
    marginTop: "28px",
    paddingTop: "20px",
    borderTop: "1px solid #1e293b",
    fontSize: "12px",
    color: "#64748b",
  },
  link: {
    color: "#34d399",
    textDecoration: "none",
    fontWeight: 600,
  },
};
