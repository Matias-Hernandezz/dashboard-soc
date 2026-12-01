declare module "react-simple-maps" {
  import type { ReactNode } from "react";

  export interface GeographyFeature {
    rsmKey: string;
    [key: string]: unknown;
  }

  export function ComposableMap(props: Record<string, unknown>): JSX.Element;
  export function ZoomableGroup(props: Record<string, unknown>): JSX.Element;
  export function Geography(props: Record<string, unknown>): JSX.Element;
  export function Marker(props: Record<string, unknown>): JSX.Element;
  export function Geographies(props: {
    geography: string;
    children: (ctx: { geographies: GeographyFeature[] }) => ReactNode;
  }): JSX.Element;
}
