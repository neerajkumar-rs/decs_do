"use client";

import React, { createContext, useContext } from "react";

export type ThemeType = "teal" | "blue" | "lavender" | "green";

export interface ThemeConfig {
  id: ThemeType;
  name: string;
  background: string;
  backgroundCSS: string;
  card: string;
  sidebar: string;
  border: string;
  defaultAccent: string;
  palette: string[];
}

export const themes: Record<ThemeType, ThemeConfig> = {
  teal: {
    id: "teal",
    name: "Ocean Teal",
    background: "#082326",
    backgroundCSS: "linear-gradient(to bottom, #0D5C63, #051e20)",
    card: "rgba(13, 46, 49, 0.5)",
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
    card: "rgba(5, 38, 89, 0.5)",
    sidebar: "#010e20",
    border: "rgba(126, 160, 197, 0.15)",
    defaultAccent: "#C2E8FF",
    palette: ["#011025", "#052659", "#5482B4", "#7EA0C5", "#C2E8FF"],
  },
  lavender: {
    id: "lavender",
    name: "Nordic Rose",
    background: "#0B1B32",
    backgroundCSS: "linear-gradient(to bottom, #0D1E4C 0%, #26415E 35%, #C48CB3 70%, #0B1B32 100%)",
    card: "rgba(38, 65, 94, 0.5)",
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
    card: "rgba(60, 81, 72, 0.5)",
    sidebar: "#0c1212",
    border: "rgba(178, 197, 130, 0.15)",
    defaultAccent: "#B2C582",
    palette: ["#1B2727", "#3C5148", "#688E4E", "#B2C582", "#D5DDDF"],
  },
};

export interface ThemeContextType {
  theme: ThemeType;
  accent: string;
  themeConfig: ThemeConfig;
  setTheme: (theme: ThemeType) => void;
  setAccent: (accent: string) => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
