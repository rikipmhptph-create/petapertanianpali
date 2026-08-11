import { CategoryStyle, GeoJSONFeature } from '../types/gis';

export const DISTINCT_PALETTE = [
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#84cc16', // Lime
  '#a855f7', // Violet
  '#6366f1', // Indigo
  '#14b8a6', // Teal
  '#eab308', // Yellow
  '#ef4444', // Red
  '#0284c7', // Sky
  '#d97706', // Amber dark
  '#059669', // Emerald dark
  '#7c3aed', // Purple dark
  '#db2777', // Pink dark
  '#2563eb', // Blue dark
  '#16a34a', // Green
];

/**
  Extracts unique values for a specific attribute field from GeoJSON features
  and returns a list of CategoryStyle with distinct default colors and editable labels.
 */
export function extractAttributeCategories(features: GeoJSONFeature[], field: string): CategoryStyle[] {
  if (!features || !field) return [];

  const valMap = new Map<string, number>();

  features.forEach((feat) => {
    const rawVal = feat.properties?.[field];
    if (rawVal !== undefined && rawVal !== null && rawVal !== '') {
      const strVal = String(rawVal).trim();
      valMap.set(strVal, (valMap.get(strVal) || 0) + 1);
    }
  });

  const uniqueValues = Array.from(valMap.keys()).slice(0, 30); // Max 30 categories

  return uniqueValues.map((val, index) => {
    const defaultColor = DISTINCT_PALETTE[index % DISTINCT_PALETTE.length];
    return {
      value: val,
      label: val,
      color: defaultColor,
      fillColor: defaultColor,
    };
  });
}
