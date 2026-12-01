import { Outlet, useLocation } from "react-router-dom";

import { DateRangePicker } from "@/components/layout/DateRangePicker";
import { AppFooter } from "@/components/layout/AppFooter";
import { Sidebar } from "@/components/layout/Sidebar";

const titles: Record<string, string> = {
  "/tablero": "Resumen",
  "/tablero/incidentes": "Incidentes",
  "/tablero/trazas": "Trazas",
  "/tablero/mitre": "MITRE",
  "/tablero/salud": "Salud",
  "/tablero/evidencia": "Evidencia",
};

export function AppShell() {
  const { pathname } = useLocation();
  const section = titles[pathname] ?? "Dashboard";

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="md:pl-[17.5rem]">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/65 backdrop-blur-xl backdrop-saturate-150">
          <div className="mx-auto flex max-w-[1680px] flex-col gap-4 px-6 py-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Mini-SOC · Solo lectura
              </p>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">{section}</h1>
            </div>
            <div className="w-full shrink-0 lg:max-w-2xl">
              <DateRangePicker />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1680px] px-6 py-8 pb-28">
          <Outlet />
        </main>
      </div>
      <AppFooter />
    </div>
  );
}
