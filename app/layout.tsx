import React from "react";

export const metadata = {
  title: "AeroDart Play",
  description: "Die offizielle AeroDart Spiel- & Turniermappe",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <head>
        {/* Lädt Tailwind CSS direkt über CDN als Fallback */}
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
