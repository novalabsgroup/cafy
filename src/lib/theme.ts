// Brand palettes the owner can pick from /admin. Free-form colour pickers make
// it too easy to end up with unreadable text, so each preset is a vetted set of
// tokens for light and dark mode (checked by `npm run test:contrast`).

export type ThemeTokens = {
  bg: string; // page background
  surface: string; // cards, sheets
  surface2: string; // subtle fills, chips, skeletons
  ink: string; // primary text
  ink2: string; // secondary text
  line: string; // hairlines and borders
  accent: string; // copper/caramel accent used for prices and highlights (text-safe on bg)
  accentSoft: string; // tinted backgrounds behind accent text
  primary: string; // main button background
  primaryInk: string; // text on primary
};

export type ThemePreset = {
  id: ThemeId;
  label: string;
  description: string;
  light: ThemeTokens;
  dark: ThemeTokens;
};

export const THEME_IDS = ["espresso", "caramel", "olive", "midnight", "rose"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const THEMES: Record<ThemeId, ThemePreset> = {
  espresso: {
    id: "espresso",
    label: "إسبريسو",
    description: "كريمي دافئ مع لمسة نحاسية",
    light: {
      bg: "#F3EBDF", surface: "#FBF7F1", surface2: "#EADFCF", ink: "#261A12", ink2: "#68543F",
      line: "#DCCBB5", accent: "#8A4D24", accentSoft: "#EDDCC8", primary: "#2B1D14", primaryInk: "#F6EEE3",
    },
    dark: {
      bg: "#15100C", surface: "#1E1712", surface2: "#2A2019", ink: "#F2E8DB", ink2: "#BCA792",
      line: "#3A2D23", accent: "#DBA26B", accentSoft: "#38281C", primary: "#DBA26B", primaryInk: "#1A120C",
    },
  },
  caramel: {
    id: "caramel",
    label: "كراميل",
    description: "عسلي فاتح ومشرق",
    light: {
      bg: "#F7EFE3", surface: "#FFFBF5", surface2: "#EFE2CF", ink: "#2C1E10", ink2: "#6B5338",
      line: "#E3D1B6", accent: "#8A5519", accentSoft: "#F0DCBF", primary: "#73441A", primaryInk: "#FFF7EC",
    },
    dark: {
      bg: "#19120C", surface: "#221911", surface2: "#2E2217", ink: "#F6EBDC", ink2: "#C6AD8C",
      line: "#3D2E20", accent: "#E6B472", accentSoft: "#3C2B1A", primary: "#E6B472", primaryInk: "#1D140B",
    },
  },
  olive: {
    id: "olive",
    label: "زيتوني",
    description: "أخضر هادئ مع كريمي",
    light: {
      bg: "#F1EEE5", surface: "#FAF8F2", surface2: "#E4E0D1", ink: "#1E2118", ink2: "#5B5E4E",
      line: "#D6D1BE", accent: "#59652C", accentSoft: "#E1E3C9", primary: "#2E381D", primaryInk: "#F3F0E4",
    },
    dark: {
      bg: "#12140E", surface: "#1A1D15", surface2: "#24281D", ink: "#ECEADF", ink2: "#B2B29E",
      line: "#33372A", accent: "#B9C67E", accentSoft: "#2C3220", primary: "#B9C67E", primaryInk: "#151810",
    },
  },
  midnight: {
    id: "midnight",
    label: "منتصف الليل",
    description: "كحلي عميق مع نحاسي",
    light: {
      bg: "#F0EDE8", surface: "#FAF8F5", surface2: "#E3DFD8", ink: "#1A1E26", ink2: "#565C68",
      line: "#D8D3CA", accent: "#8C4E2B", accentSoft: "#EEE0D5", primary: "#1C2330", primaryInk: "#F1EEE9",
    },
    dark: {
      bg: "#0F131A", surface: "#161B24", surface2: "#1F2531", ink: "#ECE7DF", ink2: "#AEB1B8",
      line: "#2A3140", accent: "#E2A67B", accentSoft: "#2F2A28", primary: "#E2A67B", primaryInk: "#12161D",
    },
  },
  rose: {
    id: "rose",
    label: "وردي ترابي",
    description: "دافئ وناعم",
    light: {
      bg: "#F6EDEA", surface: "#FDF8F6", surface2: "#ECDDD8", ink: "#2A1A1A", ink2: "#6B5250",
      line: "#E2CEC9", accent: "#94464D", accentSoft: "#F0D8D7", primary: "#3A2222", primaryInk: "#F8EEEB",
    },
    dark: {
      bg: "#170F10", surface: "#201617", surface2: "#2C1F20", ink: "#F3E6E3", ink2: "#C2A8A4",
      line: "#3B2B2C", accent: "#E59DA3", accentSoft: "#3A2426", primary: "#E59DA3", primaryInk: "#1E1213",
    },
  },
};

export function isThemeId(value: string): value is ThemeId {
  return (THEME_IDS as readonly string[]).includes(value);
}

export function getTheme(id: string | null | undefined): ThemePreset {
  return id && isThemeId(id) ? THEMES[id] : THEMES.espresso;
}

const CSS_NAMES: Record<keyof ThemeTokens, string> = {
  bg: "--bg", surface: "--surface", surface2: "--surface-2", ink: "--ink", ink2: "--ink-2",
  line: "--line", accent: "--accent", accentSoft: "--accent-soft", primary: "--primary",
  primaryInk: "--primary-ink",
};

function declarations(tokens: ThemeTokens) {
  return (Object.keys(CSS_NAMES) as (keyof ThemeTokens)[])
    .map((k) => `${CSS_NAMES[k]}:${tokens[k]};`)
    .join("");
}

/** CSS for one preset: light by default, dark under prefers-color-scheme. */
export function themeCss(id: string | null | undefined) {
  const t = getTheme(id);
  return (
    `:root{${declarations(t.light)}color-scheme:light dark;}` +
    `@media (prefers-color-scheme: dark){:root{${declarations(t.dark)}}}`
  );
}
