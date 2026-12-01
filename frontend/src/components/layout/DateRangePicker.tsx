import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDateRange } from "@/context/DateRangeContext";
import { isoToUtcLocalInput, utcLocalInputToIso } from "@/lib/format";
import { useEffect, useState } from "react";

export function DateRangePicker() {
  const { range, setRange } = useDateRange();
  const [fromLocal, setFromLocal] = useState(isoToUtcLocalInput(range.fromUtc));
  const [toLocal, setToLocal] = useState(isoToUtcLocalInput(range.toUtc));

  useEffect(() => {
    setFromLocal(isoToUtcLocalInput(range.fromUtc));
    setToLocal(isoToUtcLocalInput(range.toUtc));
  }, [range.fromUtc, range.toUtc]);

  const apply = () => {
    setRange({
      fromUtc: utcLocalInputToIso(fromLocal),
      toUtc: utcLocalInputToIso(toLocal),
    });
  };

  const clear = () => {
    setFromLocal("");
    setToLocal("");
    setRange({ fromUtc: undefined, toUtc: undefined });
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-5">
      <DateField label="Desde (UTC)" value={fromLocal} onChange={setFromLocal} />
      <DateField label="Hasta (UTC)" value={toLocal} onChange={setToLocal} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={apply}>
          Aplicar rango
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={clear}>
          Limpiar
        </Button>
      </div>
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} className="min-w-[15rem]" />
    </label>
  );
}
