import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="de">
        <body className="bg-slate-950 text-slate-100 font-sans">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
