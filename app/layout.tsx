import React from "react";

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
    <html lang="de">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/water.css@2/out/dark.css"
        />
        <style>{`
          body {
            background-color: #020617 !important;
            color: #f8fafc !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            display: flex !important;
            justify-content: center !important;
            align-items: center !important;
            min-height: 100vh !important;
            margin: 0 !important;
          }
          input, button {
            border-radius: 12px !important;
          }
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
