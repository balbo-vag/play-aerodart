import React from "react";
import GlobalLayer from "@/components/GlobalLayer";

/**
 * Gilt für alle Seiten unter /dashboard.
 * Falls es bereits eine app/dashboard/layout.tsx gibt, einfach den Import
 * und <GlobalLayer /> dort ergänzen, statt die Datei zu ersetzen.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <GlobalLayer />
    </>
  );
}
