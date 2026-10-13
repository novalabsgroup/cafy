// Verifies every theme preset keeps text readable (WCAG AA) in light and dark.
//   npm run test:contrast
import { THEMES } from "../src/lib/theme.ts";

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const pairs = [
  ["ink", "bg", 7], ["ink", "surface", 7], ["ink2", "bg", 4.5], ["ink2", "surface", 4.5],
  ["ink2", "surface2", 4.5], ["accent", "bg", 4.5], ["accent", "surface", 4.5],
  ["accent", "accentSoft", 4.5], ["primaryInk", "primary", 4.5], ["ink", "surface2", 7],
];

let failed = 0;
for (const theme of Object.values(THEMES)) {
  for (const mode of ["light", "dark"]) {
    const t = theme[mode];
    for (const [fg, bg, min] of pairs) {
      const r = ratio(t[fg], t[bg]);
      if (r < min) { failed++; console.log(`✗ ${theme.id}/${mode}: ${fg} on ${bg} = ${r.toFixed(2)} (needs ${min})`); }
    }
  }
}
console.log(failed ? `${failed} contrast failures` : `✓ all ${Object.keys(THEMES).length * 2 * pairs.length} theme pairs pass`);
process.exit(failed ? 1 : 0);
