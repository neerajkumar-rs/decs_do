"use client";

import { createContext, useContext } from "react";

// ─── Theme Config ────────────────────────────────────────────────────────────
// Each theme only needs to supply these values.
// ThemeType is automatically derived — to add a new theme, just add an entry
// to the `themes` object below. No other file needs to be updated.

export interface ThemeConfig {
  id: string;
  name: string;
  /** Solid base background color (hex) */
  background: string;
  /** CSS gradient string or solid background for the canvas */
  backgroundCSS: string;
  /** Solid card/widget surface color (hex) */
  card: string;
  /** Semi-transparent card variant — used for overlays, modals inside the canvas */
  cardOverlay: string;
  /** Sidebar/drawer background (hex) */
  sidebar: string;
  /** Border color (hex or rgba) */
  border: string;
  /** Default accent/primary color for this theme (hex) */
  defaultAccent: string;
  /** Design palette — optional, used in the theme picker preview */
  palette: string[];
  /** Whether this theme is a light mode theme */
  isLight?: boolean;
}

// ─── Theme Definitions ───────────────────────────────────────────────────────
// 👉 To add a new theme: just add a new key here.
//    ThemeType, validation, and the theme picker will all update automatically.

export const themes = {
  teal: {
    id: "teal",
    name: "Ocean Teal",
    background: "#061A1C",
    backgroundCSS: "#061A1C",
    card: "#0E292C",
    cardOverlay: "rgba(14, 41, 44, 0.95)",
    sidebar: "#041213",
    border: "rgba(82, 209, 220, 0.16)",
    defaultAccent: "#52D1DC",
    palette: ["#041213", "#061A1C", "#0E292C", "#52D1DC", "#F0FDFD"],
    isLight: false,
  },
  blue: {
    id: "blue",
    name: "Deep Blue",
    background: "#020C1B",
    backgroundCSS: "#020C1B",
    card: "#0A1E3F",
    cardOverlay: "rgba(10, 30, 63, 0.95)",
    sidebar: "#010712",
    border: "rgba(56, 189, 248, 0.16)",
    defaultAccent: "#38BDF8",
    palette: ["#010712", "#020C1B", "#0A1E3F", "#38BDF8", "#F0F9FF"],
    isLight: false,
  },
  lavender: {
    id: "lavender",
    name: "Nordic Rose",
    background: "#0D121F",
    backgroundCSS: "#0D121F",
    card: "#1A2338",
    cardOverlay: "rgba(26, 35, 56, 0.95)",
    sidebar: "#080B14",
    border: "rgba(232, 121, 249, 0.16)",
    defaultAccent: "#E879F9",
    palette: ["#080B14", "#0D121F", "#1A2338", "#E879F9", "#FDF4FF"],
    isLight: false,
  },
  green: {
    id: "green",
    name: "Sage Green",
    background: "#0F1A15",
    backgroundCSS: "#0F1A15",
    card: "#1C2E26",
    cardOverlay: "rgba(28, 46, 38, 0.95)",
    sidebar: "#0A120E",
    border: "rgba(74, 222, 128, 0.16)",
    defaultAccent: "#4ADE80",
    palette: ["#0A120E", "#0F1A15", "#1C2E26", "#4ADE80", "#F0FDF4"],
    isLight: false,
  },
  dark: {
    id: "dark",
    name: "Minimal Dark",
    background: "#121316",
    backgroundCSS: "#121316",
    card: "#1C1E24",
    cardOverlay: "rgba(28, 30, 36, 0.95)",
    sidebar: "#0C0D0F",
    border: "rgba(255, 255, 255, 0.14)",
    defaultAccent: "#3B82F6",
    palette: ["#0C0D0F", "#121316", "#1C1E24", "#3B82F6", "#F8FAFC"],
    isLight: false,
  },
  light: {
    id: "light",
    name: "Minimal Light",
    background: "#F1F5F9",
    backgroundCSS: "#F1F5F9",
    card: "#FFFFFF",
    cardOverlay: "rgba(255, 255, 255, 0.95)",
    sidebar: "#E2E8F0",
    border: "rgba(15, 23, 42, 0.12)",
    defaultAccent: "#2563EB",
    palette: ["#E2E8F0", "#F1F5F9", "#FFFFFF", "#2563EB", "#0F172A"],
    isLight: true,
  },
} as const satisfies Record<string, ThemeConfig>;

// ─── Types ───────────────────────────────────────────────────────────────────
// Derived automatically — adding a theme to the object above is the ONLY step.
export type ThemeType = keyof typeof themes;

export interface ThemeContextType {
  theme: ThemeType;
  accent: string;
  isDemo: boolean;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeType) => void;
  setAccent: (accent: string) => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined
);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
