"use client";

import { useState } from "react";
import { loginUser } from "@/app/actions/auth";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await loginUser(formData);

    setLoading(false);

    if (result.success) {
      alert(`Willkommen zurück, ${result.session?.username}!`);
    } else {
      setError(result.message || "Anmeldung fehlgeschlagen.");
    }
  }

  return (
    // Nutze hier exakt deine ursprüngliche Form und JSX-Struktur
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="error-box">
          {error}
        </div>
      )}
      
      {/* Passe die Inputs mit deinen ursprünglichen CSS-Klassen an */}
      <input 
        type="text" 
        name="username" 
        placeholder="BENUTZERNAME" 
        required 
      />
      
      <input 
        type="password" 
        name="password" 
        placeholder="PASSWORT" 
        required 
      />

      <button type="submit" disabled={loading}>
        {loading ? "PRÜFE..." : "ANMELDEN & SPIELEN"}
      </button>
    </form>
  );
}
