"use client";

import React, { createContext, useContext } from "react";

// ─── Theme Config ────────────────────────────────────────────────────────────
// Each theme only needs to supply these values.
// ThemeType is automatically derived — to add a new theme, just add an entry
// to the `themes` object below. No other file needs to be updated.

export interface ThemeConfig {
  id: string;
  name: string;
  /** Solid base background color (hex) */
  background: string;
  /** CSS gradient string for the canvas background */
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
}

// ─── Theme Definitions ───────────────────────────────────────────────────────
// 👉 To add a new theme: just add a new key here.
//    ThemeType, validation, and the theme picker will all update automatically.

export const themes = {
  teal: {
    id: "teal",
    name: "Ocean Teal",
    background: "#082326",
    backgroundCSS: "linear-gradient(to bottom, #0D5C63, #051e20)",
    card: "#0d2e31",
    cardOverlay: "rgba(13, 46, 49, 0.95)",
    sidebar: "#061819",
    border: "rgba(120, 205, 215, 0.15)",
    defaultAccent: "#78CDD7",
    palette: ["#0D5C63", "#247B7B", "#44A1A0", "#78CDD7", "#FFFFFA"],
  },
  blue: {
    id: "blue",
    name: "Deep Blue",
    background: "#011025",
    backgroundCSS: "linear-gradient(to bottom, #052659, #010815)",
    card: "#052659",
    cardOverlay: "rgba(5, 38, 89, 0.95)",
    sidebar: "#010e20",
    border: "rgba(126, 160, 197, 0.15)",
    defaultAccent: "#C2E8FF",
    palette: ["#011025", "#052659", "#5482B4", "#7EA0C5", "#C2E8FF"],
  },
  lavender: {
    id: "lavender",
    name: "Nordic Rose",
    background: "#0B1B32",
    backgroundCSS:
      "linear-gradient(to bottom, #0D1E4C 0%, #26415E 35%, #C48CB3 70%, #0B1B32 100%)",
    card: "#26415E",
    cardOverlay: "rgba(38, 65, 94, 0.95)",
    sidebar: "#040a14",
    border: "rgba(196, 140, 179, 0.15)",
    defaultAccent: "#C48CB3",
    palette: ["#0D1E4C", "#C48CB3", "#E5C9D7", "#83A6CE", "#26415E", "#0B1B32"],
  },
  green: {
    id: "green",
    name: "Sage Green",
    background: "#1B2727",
    backgroundCSS: "linear-gradient(to bottom, #3C5148, #121b1b)",
    card: "#3C5148",
    cardOverlay: "rgba(60, 81, 72, 0.95)",
    sidebar: "#0c1212",
    border: "rgba(178, 197, 130, 0.15)",
    defaultAccent: "#B2C582",
    palette: ["#1B2727", "#3C5148", "#688E4E", "#B2C582", "#D5DDDF"],
  },
} as const satisfies Record<string, ThemeConfig>;

// ─── Types ───────────────────────────────────────────────────────────────────
// Derived automatically — adding a theme to the object above is the ONLY step.
export type ThemeType = keyof typeof themes;

export interface ThemeContextType {
  theme: ThemeType;
  accent: string;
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
