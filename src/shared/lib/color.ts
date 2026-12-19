/**
 * Pure color & contrast utilities for white-label tenant theming.
 * Computes WCAG relative luminance to pick #FFFFFF or #0F172A foregrounds.
 */

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** Returns '#FFFFFF' or '#0F172A' depending on which gives higher WCAG contrast against `bgHex`. */
export function getContrastTextColor(bgHex: string, fallback = '#FFFFFF'): string {
  const rgb = parseHexRgb(bgHex);
  if (!rgb) return fallback;
  const lum = relativeLuminance(rgb[0], rgb[1], rgb[2]);
  // Threshold ~0.179 balances white vs dark slate contrast ratios
  return lum > 0.36 ? '#0F172A' : '#FFFFFF';
}
