import { Info } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function MttaMttrHelp({ variant }: { variant: "mtta" | "mttr" }) {
  const text =
    variant === "mtta"
      ? "Fórmula MTTA: incident.created_at − event.wazuh_timestamp. Los valores mostrados son mediana, P95 y máximo en segundos."
      : "Fórmula MTTR: incident.resolved_at − event.wazuh_timestamp (solo incidentes con cierre). Mediana, P95 y máximo en segundos.";

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Fórmulas MTTA/MTTR"
          >
            <Info className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-left leading-relaxed">
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
