import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata = {
  title: "AeroDart Pro-Tour",
  description: "High-Performance Competitive Darts Platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="de">
        <body className="bg-slate-950 text-slate-100 antialiased font-sans">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
