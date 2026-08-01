"use client";

import React, { useState, useEffect } from "react";
import { ThemeContext, ThemeType, themes, ThemeConfig } from "@/lib/theme-context";
import { supabase } from "@/lib/supabase";

interface ThemeProviderProps {
  children: React.ReactNode;
}

// Utility to calculate relative luminance and return black or white text
function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace("#", "");
  if (hex.length !== 6) return "#ffffff"; // fallback
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  // YIQ formula
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 135 ? "#000000" : "#ffffff";
}

// Helper to convert hex to rgb components for Tailwind opacity modifiers
function hexToRgb(hexColor: string): string {
  const hex = hexColor.replace("#", "");
  if (hex.length !== 6) return "255, 255, 255";
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeType>("teal");
  const [accent, setAccentState] = useState<string>("#78CDD7");
  const [isMounted, setIsMounted] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("decdo-theme") as ThemeType;
    const savedAccent = localStorage.getItem("decdo-accent");
    
    if (savedTheme && themes[savedTheme]) {
      setThemeState(savedTheme);
      if (savedAccent) {
        setAccentState(savedAccent);
      } else {
        setAccentState(themes[savedTheme].defaultAccent);
      }
    }
    setIsMounted(true);
  }, []);

  // Sync with Supabase auth
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      if (user) {
        // Fetch profile theme/accent
        const { data } = await supabase
          .from("user_profiles")
          .select("theme, accent")
          .eq("id", user.id)
          .single();
        if (data) {
          if (data.theme && themes[data.theme as ThemeType]) setThemeState(data.theme as ThemeType);
          if (data.accent) setAccentState(data.accent);
        }
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const setTheme = async (newTheme: ThemeType) => {
    if (themes[newTheme]) {
      setThemeState(newTheme);
      localStorage.setItem("decdo-theme", newTheme);
      // Auto-update accent to the default accent of the new theme
      const newAccent = themes[newTheme].defaultAccent;
      setAccentState(newAccent);
      localStorage.setItem("decdo-accent", newAccent);

      if (userId) {
        await supabase
          .from("user_profiles")
          .update({ theme: newTheme, accent: newAccent, updated_at: new Date().toISOString() })
          .eq("id", userId);
      }
    }
  };

  const setAccent = async (newAccent: string) => {
    setAccentState(newAccent);
    localStorage.setItem("decdo-accent", newAccent);

    if (userId) {
      await supabase
        .from("user_profiles")
        .update({ accent: newAccent, updated_at: new Date().toISOString() })
        .eq("id", userId);
    }
  };

  const themeConfig = themes[theme];

  // Apply CSS variables to root element
  useEffect(() => {
    if (!isMounted) return;

    const root = document.documentElement;
    const config = themes[theme];

    // Remove old theme classes and add new one
    Object.keys(themes).forEach((t) => {
      root.classList.remove(`theme-${t}`);
    });
    root.classList.add(`theme-${theme}`);
    root.classList.add("dark"); // Force dark variant rules since all custom themes are dark

    // Apply color variables
    root.style.setProperty("--background", config.background);
    root.style.setProperty("--card", config.card);
    root.style.setProperty("--card-rgb", hexToRgb(config.card));
    // Popover/dropdown/tooltip backgrounds — match the card surface
    root.style.setProperty("--popover", config.card);
    root.style.setProperty("--popover-foreground", "#ffffff");
    // Muted & secondary — slightly darker than card (derived by compositing)
    root.style.setProperty("--muted", config.card);
    root.style.setProperty("--muted-foreground", "rgba(255, 255, 255, 0.55)");
    root.style.setProperty("--secondary", config.card);
    root.style.setProperty("--secondary-foreground", "#ffffff");
    root.style.setProperty("--sidebar", config.sidebar);
    root.style.setProperty("--border", config.border);
    root.style.setProperty("--sidebar-border", config.border);
    root.style.setProperty("--primary", accent);
    root.style.setProperty("--primary-rgb", hexToRgb(accent));

    const contrast = getContrastColor(accent);
    root.style.setProperty("--primary-foreground", contrast);
    const ring = `rgba(${hexToRgb(accent)}, 0.4)`;
    root.style.setProperty("--ring", ring);
    root.style.setProperty("--sidebar-ring", ring);

    // Parse gradients for background CSS
    const gradient = config.backgroundCSS;
    root.style.setProperty("--bg-gradient", gradient);
  }, [theme, accent, isMounted]);

  useEffect(() => {
    const handleSetThemeEvent = (e: Event) => {
      const targetTheme = (e as CustomEvent).detail as ThemeType;
      if (themes[targetTheme]) {
        setTheme(targetTheme);
      }
    };
    const handleSetAccentEvent = (e: Event) => {
      const targetAccent = (e as CustomEvent).detail as string;
      if (targetAccent) {
        setAccent(targetAccent);
      }
    };
    window.addEventListener("decdo-set-theme", handleSetThemeEvent);
    window.addEventListener("decdo-set-accent", handleSetAccentEvent);
    return () => {
      window.removeEventListener("decdo-set-theme", handleSetThemeEvent);
      window.removeEventListener("decdo-set-accent", handleSetAccentEvent);
    };
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, accent, themeConfig, setTheme, setAccent }}>
      <div className="theme-transition h-full w-full">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
