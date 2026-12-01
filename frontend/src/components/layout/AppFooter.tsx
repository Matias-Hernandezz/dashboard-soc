import { useApiMeta } from "@/context/ApiMetaContext";
import { useDateRange } from "@/context/DateRangeContext";
import { formatRange, formatUtcLabel } from "@/lib/format";

export function AppFooter() {
  const { meta } = useApiMeta();
  const { queryParams, range } = useDateRange();

  const generated = meta?.generated_at
    ? formatUtcLabel(meta.generated_at)
    : "pendiente de primera consulta";

  const rangeFrom = meta?.data_range?.from ?? queryParams.from ?? range.fromUtc;
  const rangeTo = meta?.data_range?.to ?? queryParams.to ?? range.toUtc;
  const rangeLabel = formatRange(rangeFrom, rangeTo);

  const commit = meta?.git_commit ?? "—";

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.06] bg-background/80 px-6 py-2.5 text-center text-[0.6875rem] tracking-wide text-muted-foreground backdrop-blur-xl md:pl-[17.5rem]">
      Datos al {generated} · rango {rangeLabel} · commit {commit}
    </footer>
  );
}
