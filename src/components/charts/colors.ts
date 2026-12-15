/*
 * Chart palette validated with the dataviz validator (light surface #fff):
 * lightness band, chroma floor, CVD separation, normal-vision floor and
 * 3:1 contrast all pass. Status colours are intentionally not reused.
 *
 * Kept apart from usage-charts.tsx so importing a colour does not pull
 * Recharts into the initial bundle.
 */
export const SERIES_COLORS = { inbound: "#0D9488", outbound: "#8B5CF6", single: "#0D9488" } as const;
