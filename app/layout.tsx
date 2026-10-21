import "./globals.css";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"; // oder dein supabase import
import { cookies } from "next/headers";

export const metadata = {
  title: "AeroDart Dashboard",
  description: "FlyHigh for Everyone - AeroDart is a web application for managing and tracking your flights, providing you with real-time information and insights.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const isMaintenanceMode = process.env.NEXT_PUBLIC_MAINTENANCE_MODE === "true";

  if (isMaintenanceMode) {
    return (
      <html lang="de">
        <body className="bg-[#0a0708] text-white min-h-screen flex items-center justify-center font-sans p-4 antialiased">
          <div className="max-w-md text-center space-y-4 bg-[#120a0e] border border-rose-900/50 p-8 rounded-2xl shadow-2xl">
            <div className="text-4xl">🛠️</div>
            <h1 className="text-xl font-black uppercase tracking-wider text-rose-500">Wartungsmodus</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              AeroDart wird gerade aktualisiert oder gewartet. Wir sind in Kürze wieder für dich da!
            </p>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="de">
      <body className="bg-slate-950 text-slate-100 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}