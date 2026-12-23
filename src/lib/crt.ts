import type { CSSProperties } from "react";

export type Phosphor = "green" | "amber" | "ice";

export type CrtSettings = {
  phosphor: Phosphor;
  brightness: number;
  scanlines: number;
  glow: number;
  flicker: boolean;
  curvature: boolean;
  sound: boolean;
};

export const DEFAULT_CRT: CrtSettings = {
  phosphor: "green",
  brightness: 1,
  scanlines: 0.55,
  glow: 0.65,
  flicker: true,
  curvature: true,
  sound: true,
};

export const PHOSPHORS: Record<
  Phosphor,
  { label: string; short: string; vars: Record<string, string> }
> = {
  green: {
    label: "P1 GREEN",
    short: "P1",
    vars: {
      "--phos": "#33ff66",
      "--phos-bright": "#b6ffcb",
      "--phos-dim": "#1d7a3c",
      "--phos-ink": "#c9f7d2",
      "--phos-muted": "#6fae7c",
      "--phos-rgb": "51 255 102",
      "--on-phos": "#04120a",
    },
  },
  amber: {
    label: "P3 AMBER",
    short: "P3",
    vars: {
      "--phos": "#ffb000",
      "--phos-bright": "#ffe3a8",
      "--phos-dim": "#8a5c07",
      "--phos-ink": "#ffe7c2",
      "--phos-muted": "#bb8b45",
      "--phos-rgb": "255 176 0",
      "--on-phos": "#1a1000",
    },
  },
  ice: {
    label: "P4 ICE",
    short: "P4",
    vars: {
      "--phos": "#8fd8ff",
      "--phos-bright": "#eaf8ff",
      "--phos-dim": "#3d6f8c",
      "--phos-ink": "#dff1ff",
      "--phos-muted": "#7fa6bf",
      "--phos-rgb": "143 216 255",
      "--on-phos": "#04121c",
    },
  },
};

const CRT_KEY = "retrobase-crt";

export function loadCrt(): CrtSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(CRT_KEY) || "null");
    if (raw && typeof raw === "object") return { ...DEFAULT_CRT, ...raw };
  } catch {
    /* ignore */
  }
  return DEFAULT_CRT;
}

export function saveCrt(s: CrtSettings) {
  try {
    localStorage.setItem(CRT_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function crtVars(s: CrtSettings): CSSProperties {
  return {
    ...PHOSPHORS[s.phosphor].vars,
    "--scan": String(s.scanlines),
    "--glow": String(s.glow),
    "--bright": String(s.brightness),
  } as CSSProperties;
}
