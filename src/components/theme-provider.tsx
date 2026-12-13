"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ThemeContext, ThemeType, themes } from "@/lib/theme-context";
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
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const handleDemoMode = (event: Event) => {
      const nextIsDemo = Boolean((event as CustomEvent).detail);
      setIsDemo(nextIsDemo);
      if (nextIsDemo) {
        const savedTheme = sessionStorage.getItem("decdo-demo-theme") as ThemeType | null;
        const savedAccent = sessionStorage.getItem("decdo-demo-accent");
        const nextTheme = savedTheme && themes[savedTheme] ? savedTheme : "teal";
        setThemeState(nextTheme);
        setAccentState(savedAccent || themes[nextTheme].defaultAccent);
      } else {
        sessionStorage.removeItem("decdo-demo-theme");
        sessionStorage.removeItem("decdo-demo-accent");
        sessionStorage.removeItem("decdo-demo-user-bio");
        const savedTheme = localStorage.getItem("decdo-theme") as ThemeType | null;
        const nextTheme = savedTheme && themes[savedTheme] ? savedTheme : "teal";
        setThemeState(nextTheme);
        setAccentState(localStorage.getItem("decdo-accent") || themes[nextTheme].defaultAccent);
      }
    };
    window.addEventListener("decdo-demo-mode-changed", handleDemoMode);
    return () => window.removeEventListener("decdo-demo-mode-changed", handleDemoMode);
  }, []);

  // Load from localStorage on mount
  useEffect(() => {
    const initTimer = setTimeout(() => {
      const savedTheme = (isDemo ? sessionStorage.getItem("decdo-demo-theme") : localStorage.getItem("decdo-theme")) as ThemeType | null;
      const savedAccent = isDemo ? sessionStorage.getItem("decdo-demo-accent") : localStorage.getItem("decdo-accent");

      if (savedTheme && themes[savedTheme]) {
        setThemeState(savedTheme);
        if (savedAccent) {
          setAccentState(savedAccent);
        } else {
          setAccentState(themes[savedTheme].defaultAccent);
        }
      }
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(initTimer);
  }, [isDemo]);

  // Sync with Supabase auth
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      if (user) {
        try {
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
        } catch (e) {
          console.warn("Could not fetch theme profile:", e);
        }
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const setTheme = useCallback(async (newTheme: ThemeType) => {
    if (themes[newTheme]) {
      setThemeState(newTheme);
      (isDemo ? sessionStorage : localStorage).setItem(isDemo ? "decdo-demo-theme" : "decdo-theme", newTheme);
      // Auto-update accent to the default accent of the new theme
      const newAccent = themes[newTheme].defaultAccent;
      setAccentState(newAccent);
      (isDemo ? sessionStorage : localStorage).setItem(isDemo ? "decdo-demo-accent" : "decdo-accent", newAccent);

      if (userId && !isDemo) {
        try {
          await supabase
            .from("user_profiles")
            .update({ theme: newTheme, accent: newAccent, updated_at: new Date().toISOString() })
            .eq("id", userId);
        } catch (e) {
          console.warn("Could not sync theme:", e);
        }
      }
    }
  }, [userId, isDemo]);

  const setAccent = useCallback(async (newAccent: string) => {
    setAccentState(newAccent);
    (isDemo ? sessionStorage : localStorage).setItem(isDemo ? "decdo-demo-accent" : "decdo-accent", newAccent);

    if (userId && !isDemo) {
      try {
        await supabase
          .from("user_profiles")
          .update({ accent: newAccent, updated_at: new Date().toISOString() })
          .eq("id", userId);
      } catch (e) {
        console.warn("Could not sync accent:", e);
      }
    }
  }, [userId, isDemo]);

  const setThemeRef = useRef(setTheme);
  const setAccentRef = useRef(setAccent);
  useEffect(() => {
    setThemeRef.current = setTheme;
    setAccentRef.current = setAccent;
  }, [setTheme, setAccent]);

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
    
    if (config.isLight) {
      root.classList.remove("dark");
      root.style.setProperty("--foreground", "#0F172A");
      root.style.setProperty("--card-foreground", "#0F172A");
      root.style.setProperty("--popover-foreground", "#0F172A");
      root.style.setProperty("--muted-foreground", "#475569");
      root.style.setProperty("--subtle-foreground", "#64748B");
      root.style.setProperty("--secondary-foreground", "#0F172A");
      root.style.setProperty("--sidebar-foreground", "#0F172A");
      root.style.setProperty("--border", "rgba(15, 23, 42, 0.12)");
      root.style.setProperty("--input", "rgba(15, 23, 42, 0.08)");
      root.style.setProperty("--accent", "rgba(15, 23, 42, 0.05)");
    } else {
      root.classList.add("dark");
      root.style.setProperty("--foreground", "#F8FAFC");
      root.style.setProperty("--card-foreground", "#F8FAFC");
      root.style.setProperty("--popover-foreground", "#F8FAFC");
      root.style.setProperty("--muted-foreground", "rgba(248, 250, 252, 0.72)");
      root.style.setProperty("--subtle-foreground", "rgba(248, 250, 252, 0.48)");
      root.style.setProperty("--secondary-foreground", "#F8FAFC");
      root.style.setProperty("--sidebar-foreground", "#F8FAFC");
      root.style.setProperty("--border", config.border);
      root.style.setProperty("--input", "rgba(255, 255, 255, 0.12)");
      root.style.setProperty("--accent", "rgba(255, 255, 255, 0.05)");
    }

    // Motion & Physics Tokens
    root.style.setProperty("--ease-snappy", "cubic-bezier(0.2, 0.8, 0.2, 1)");
    root.style.setProperty("--ease-smooth", "cubic-bezier(0.16, 1, 0.3, 1)");

    // Functional Semantic State Colors
    root.style.setProperty("--functional-success", "#10B981");
    root.style.setProperty("--functional-warning", "#F59E0B");
    root.style.setProperty("--functional-danger", "#EF4444");
    root.style.setProperty("--functional-info", "#3B82F6");

    // Apply color variables
    root.style.setProperty("--background", config.background);
    root.style.setProperty("--card", config.card);
    root.style.setProperty("--card-rgb", hexToRgb(config.card));
    root.style.setProperty("--popover", config.card);
    root.style.setProperty("--muted", config.card);
    root.style.setProperty("--secondary", config.card);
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

    root.style.setProperty("--bg-gradient", config.backgroundCSS);
  }, [theme, accent, isMounted]);

  useEffect(() => {
    const handleSetThemeEvent = (e: Event) => {
      const targetTheme = (e as CustomEvent).detail as ThemeType;
      if (themes[targetTheme]) {
        setThemeRef.current(targetTheme);
      }
    };
    const handleSetAccentEvent = (e: Event) => {
      const targetAccent = (e as CustomEvent).detail as string;
      if (targetAccent) {
        setAccentRef.current(targetAccent);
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
    <ThemeContext.Provider value={{ theme, accent, isDemo, themeConfig, setTheme, setAccent }}>
      <div className="theme-transition h-full w-full">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
