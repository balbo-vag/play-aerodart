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
    <div style={styles.card}>
      <div style={styles.header}>
        <img src="/logo.png" alt="AeroDart Logo" style={styles.logo} />
        <h1 style={styles.title}>AERODART PRO-TOUR</h1>
        <p style={styles.subtitle}>KeyAuth Access Terminal</p>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <form onSubmit={handleLogin} style={styles.form}>
        <label style={styles.label}>Lizenzschlüssel (KeyAuth)</label>
        <input
          type="text"
          required
          placeholder="AERO-XXXX-XXXX-XXXX"
          value={licenseKey}
          onChange={(e) => setLicenseKey(e.target.value)}
          style={styles.input}
        />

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
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  card: {
    backgroundColor: "#0f172a",
    border: "1px solid #1e293b",
    borderRadius: "24px",
    padding: "40px",
    width: "100%",
    maxWidth: "420px",
    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)",
    textAlign: "center",
  },
  header: {
    marginBottom: "28px",
  },
  logo: {
    height: "48px",
    width: "auto",
    marginBottom: "12px",
    objectFit: "contain",
  },
  title: {
    fontSize: "20px",
    fontWeight: "bold",
    letterSpacing: "2px",
    color: "#ffffff",
    margin: "0 0 4px 0",
  },
  subtitle: {
    fontSize: "12px",
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    margin: 0,
  },
  error: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.2)",
    color: "#f87171",
    padding: "10px",
    borderRadius: "10px",
    fontSize: "13px",
    marginBottom: "20px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    textAlign: "left",
  },
  label: {
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "1px",
    color: "#94a3b8",
    fontWeight: 600,
  },
  input: {
    backgroundColor: "#020617",
    border: "1px solid #334155",
    color: "#ffffff",
    padding: "14px",
    fontSize: "14px",
    textAlign: "center",
    letterSpacing: "2px",
    fontFamily: "monospace",
    width: "100%",
    boxSizing: "border-box",
  },
  button: {
    backgroundColor: "#10b981",
    color: "#020617",
    fontWeight: "bold",
    padding: "14px",
    fontSize: "13px",
    textTransform: "uppercase",
    letterSpacing: "1px",
    border: "none",
    cursor: "pointer",
    marginTop: "8px",
    transition: "background 0.2s",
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
