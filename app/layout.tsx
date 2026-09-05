import React from "react";
import "./globals.css";

export const metadata = {
  title: "AeroDart Play — Access Terminal",
  description: "Die offizielle AeroDart Spiel- & Dashboard-Oberfläche",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased font-sans min-h-screen">
        {children}
      </body>
    </html>
  );
}
