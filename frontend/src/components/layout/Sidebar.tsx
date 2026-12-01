import { Activity, FileSearch, LayoutDashboard, Network, Shield, Swords } from "lucide-react";
import { NavLink } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

import { cn } from "@/lib/utils";

const links = [
  { to: "/tablero", label: "Resumen", icon: LayoutDashboard },
  { to: "/tablero/incidentes", label: "Incidentes", icon: Swords },
  { to: "/tablero/trazas", label: "Trazas", icon: Network },
  { to: "/tablero/mitre", label: "MITRE", icon: Shield },
  { to: "/tablero/salud", label: "Salud", icon: Activity },
  { to: "/tablero/evidencia", label: "Evidencia", icon: FileSearch },
] as const;

export function Sidebar() {
  const { logout } = useAuth();
  return (
    <aside className="fixed left-0 top-0 z-50 flex h-full w-[17.5rem] flex-col border-r border-white/[0.06] bg-card/45 backdrop-blur-2xl backdrop-saturate-150">
      <div className="px-5 pb-6 pt-7">
        <div className="mb-3 flex size-10 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/25">
          <Shield className="size-5 text-primary" strokeWidth={1.75} />
        </div>
        <p className="text-[0.6875rem] font-medium uppercase tracking-[0.2em] text-muted-foreground">LogSquad</p>
        <h1 className="mt-1 text-lg font-semibold tracking-tight text-foreground">Dashboard SOC</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Wazuh → n8n → Neon</p>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="Principal">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/tablero"}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
                isActive
                  ? "bg-primary/12 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.2)]"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
              )
            }
          >
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-lg bg-muted/50 transition-colors group-hover:bg-muted",
              )}
            >
              <Icon className="size-4 shrink-0 opacity-90" strokeWidth={1.75} />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/[0.06] p-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-10 w-full justify-start rounded-xl text-muted-foreground hover:text-foreground"
          onClick={() => logout()}
        >
          Cerrar sesión
        </Button>
      </div>
    </aside>
  );
}
