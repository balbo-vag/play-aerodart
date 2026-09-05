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
      // Erfolgreich eingeloggt!
      alert(`Willkommen zurück, ${result.session?.username}!`);
      // Hier kannst du weiterleiten, z. B. router.push("/dashboard")
    } else {
      setError(result.message || "Anmeldung fehlgeschlagen");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="error-box">{error}</div>}
      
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
