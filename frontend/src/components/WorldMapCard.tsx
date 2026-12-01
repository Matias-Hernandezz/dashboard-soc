import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";

import { DataCard } from "@/components/DataCard";
import { useSocQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import type { GeoWorldPoint } from "@/lib/types";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

function markerRadius(count: number, max: number) {
  if (max <= 0) return 4;
  return 3 + (count / max) * 10;
}

export function WorldMapCard() {
  const geo = useSocQuery(["geo-world"], api.geoWorld);
  const points = geo.data?.data ?? [];
  const max = points.reduce((m, p) => Math.max(m, p.event_count), 0);

  return (
    <DataCard
      title="Mapa mundial de orígenes"
      description="Centroides por país (lat/lon promedio de eventos en el rango UTC)."
      isLoading={geo.isLoading}
      error={geo.error}
      isEmpty={geo.data?.data === null || points.length === 0}
    >
      <div className="h-[320px] w-full">
        <ComposableMap projectionConfig={{ scale: 140 }}>
          <ZoomableGroup center={[0, 20]} zoom={1}>
            <Geographies geography={GEO_URL}>
              {({ geographies }: { geographies: { rsmKey: string }[] }) =>
                geographies.map((g) => (
                  <Geography
                    key={g.rsmKey}
                    geography={g}
                    fill="hsl(217 33% 14%)"
                    stroke="hsl(217 33% 22%)"
                    style={{ default: { outline: "none" }, hover: { outline: "none" }, pressed: { outline: "none" } }}
                  />
                ))
              }
            </Geographies>
            {points.map((p: GeoWorldPoint) =>
              p.lat != null && p.lon != null ? (
                <Marker key={p.country} coordinates={[p.lon, p.lat]}>
                  <circle r={markerRadius(p.event_count, max)} fill="hsl(187 85% 43%)" fillOpacity={0.85} />
                  <title>
                    {p.country}: {p.event_count} eventos
                  </title>
                </Marker>
              ) : null,
            )}
          </ZoomableGroup>
        </ComposableMap>
      </div>
    </DataCard>
  );
}
