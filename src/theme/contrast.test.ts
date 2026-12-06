import { palette, type ColorName } from './tokens';

function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const pairs: [ColorName, ColorName][] = [
  ...(['text', 'textStrong', 'muted', 'accentText'] as const).flatMap((fg) =>
    (['bg', 'surface', 'surface2'] as const).map((bg): [ColorName, ColorName] => [fg, bg]),
  ),
  ['primaryText', 'primary'],
  ['danger', 'bg'],
  ['success', 'bg'],
];

describe.each(['light', 'dark'] as const)('%s palette contrast', (scheme) => {
  it.each(pairs)('%s on %s >= 4.5', (fg, bg) => {
    const p = palette[scheme];
    expect(ratio(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
