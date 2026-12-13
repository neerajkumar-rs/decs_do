"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, PanelLeftClose, PanelLeftOpen, ShieldCheck, Flame, LogOut, BarChart2, Trash2, Lock, RefreshCw } from "lucide-react";
import { useTheme, ThemeType, themes } from "@/lib/theme-context";
import { supabase } from "@/lib/supabase";
import { calculateDuolingoStreak, formatLocalDate } from "@/lib/streak";
import { countBioWords, limitBioWords, MAX_BIO_WORDS } from "@/lib/user-bio";
import {
  clearCachedGeminiModels,
  clearPreferredGeminiModel,
  getCachedGeminiModels,
  getPreferredGeminiModel,
  saveCachedGeminiModels,
  savePreferredGeminiModel,
  type GeminiModelOption,
} from "@/lib/gemini-model-cache";

interface SettingsDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  isDemo?: boolean;
}

export function SettingsDrawer({ isOpen, onToggle, isDemo = false }: SettingsDrawerProps) {
  const { theme, accent, setTheme, setAccent } = useTheme();

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [cloudDisplayName, setCloudDisplayName] = useState<string | null>(null);
  const [clearedNotice, setClearedNotice] = useState(false);

  const handleClearChatHistory = () => {
    window.dispatchEvent(new Event("decdo-clear-chat-history"));
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 2000);
  };

  // Gemini API Key configs
  const [geminiKey, setGeminiKey] = useState("");
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const geminiSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [availableModels, setAvailableModels] = useState<GeminiModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  const [hasSavedModel, setHasSavedModel] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");

  const loadAvailableModels = useCallback(async (demoApiKey?: string) => {
    const apiKey = isDemo
      ? (demoApiKey ?? sessionStorage.getItem("decdo-demo-gemini-key") ?? "").trim()
      : "";

    if (isDemo && !apiKey) {
      setAvailableModels([]);
      setModelsError("");
      setModelsLoading(false);
      return;
    }

    setModelsLoading(true);
    setModelsError("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const body: { clientApiKey?: string } = {};

      if (isDemo) {
        body.clientApiKey = apiKey;
      } else {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) throw new Error("Sign in to load your saved Gemini models.");
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch("/api/models", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load available models.");

      const models = Array.isArray(result.models) ? result.models : [];
      setAvailableModels(models);
      if (models.length === 0) {
        clearCachedGeminiModels(isDemo, userId);
        setModelsError("No models answered the short text test for this key.");
        return;
      }

      saveCachedGeminiModels(isDemo, userId, models);
      const savedModel = getPreferredGeminiModel(isDemo, userId);
      const selected = models.find((model: { id: string }) => model.id === savedModel)
        || models.find((model: { id: string }) => model.id === "gemini-2.5-flash")
        || models[0];
      setSelectedModel(selected.id);
      setHasSavedModel(true);
      savePreferredGeminiModel(isDemo, userId, selected.id);
    } catch (error) {
      setModelsError(error instanceof Error ? error.message : "Could not load available models.");
    } finally {
      setModelsLoading(false);
    }
  }, [isDemo, userId]);

  // User Bio & Context configs
  const [userBio, setUserBio] = useState("");
  const bioSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bioTextareaRef = useRef<HTMLTextAreaElement>(null);
  const bioWordCount = countBioWords(userBio);

  useEffect(() => {
    const textarea = bioTextareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 320)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 320 ? "auto" : "hidden";
  }, [userBio, isOpen]);

  useEffect(() => {
    const handleBioUpdate = (event: Event) => {
      const updatedBio = (event as CustomEvent<unknown>).detail;
      if (typeof updatedBio === "string") setUserBio(limitBioWords(updatedBio));
    };
    window.addEventListener("decdo-user-bio-updated", handleBioUpdate);
    return () => window.removeEventListener("decdo-user-bio-updated", handleBioUpdate);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const savedBio = isDemo
        ? sessionStorage.getItem("decdo-demo-user-bio")
        : localStorage.getItem("decdo-user-bio");
      if (savedBio) setUserBio(savedBio);

      const savedModel = getPreferredGeminiModel(isDemo, userId);
      setSelectedModel(savedModel || "gemini-2.5-flash");
      setHasSavedModel(Boolean(savedModel));
      const cachedModels = getCachedGeminiModels(isDemo, userId);
      setAvailableModels(cachedModels || []);

      if (isDemo) {
        const demoKey = sessionStorage.getItem("decdo-demo-gemini-key") || "";
        setGeminiKey(demoKey);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [isDemo, userId]);

  // Bug #7: Close drawer with Escape key for standard UX
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onToggle();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onToggle]);

  const handleBioChange = (newBio: string) => {
    const limitedBio = limitBioWords(newBio);
    setUserBio(limitedBio);
    if (isDemo) {
      sessionStorage.setItem("decdo-demo-user-bio", limitedBio);
    } else {
      localStorage.setItem("decdo-user-bio", limitedBio);
    }
    window.dispatchEvent(new CustomEvent("decdo-user-bio-updated", { detail: limitedBio }));

    if (bioSaveTimer.current) clearTimeout(bioSaveTimer.current);
    bioSaveTimer.current = setTimeout(async () => {
      if (userId && !isDemo) {
        try {
          await supabase.from("user_profiles").update({ user_bio: limitedBio }).eq("id", userId);
        } catch (e) {
          console.error("Error saving user bio to DB:", e);
        }
      }
    }, 800);
  };

  useEffect(() => {
    // In demo mode: skip ALL Supabase auth listeners — no user data should leak into demo
    if (isDemo) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) {
        try {
          // Fetch display name and bio from Supabase profile
          const { data } = await supabase
            .from("user_profiles")
            .select("display_name, user_bio")
            .eq("id", user.id)
            .single();
          if (data?.display_name) {
            setCloudDisplayName(data.display_name);
          }
          if (data?.user_bio) {
            setUserBio(data.user_bio);
            localStorage.setItem("decdo-user-bio", data.user_bio);
          }
        } catch (e) {
          console.warn("Could not fetch user profile in SettingsDrawer:", e);
        }

        // Only fetch the API key on actual sign-in events (not silent token refreshes).
        // Token refresh fires onAuthStateChange every hour and would cause decrypt failures
        // to blank the field if the user already has their key loaded.
        if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
          try {
            const { data: { session: currentSession } } = await supabase.auth.getSession();
            const res = await fetch("/api/key", {
              headers: {
                "Authorization": `Bearer ${currentSession?.access_token || ""}`
              }
            });
            if (res.ok) {
              const keyJson = await res.json();
              // Only update the field if we actually got a key back.
              // Never blank out an existing key due to a transient decrypt failure.
              if (keyJson.apiKey) {
                setGeminiKey(keyJson.apiKey);
              }
            }
          } catch (e) {
            console.warn("Could not fetch API key securely:", e);
          }
        }
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleGeminiKeyChange = async (val: string) => {
    setGeminiKey(val);
    setAvailableModels([]);
    setModelsError("");
    setSelectedModel("gemini-2.5-flash");
    setHasSavedModel(false);
    clearPreferredGeminiModel(isDemo, userId);
    clearCachedGeminiModels(isDemo, userId);
    if (isDemo) {
      sessionStorage.setItem("decdo-demo-gemini-key", val);
      window.dispatchEvent(new CustomEvent("decdo-demo-gemini-key-updated", { detail: val }));
      return;
    }
    // Debounce: only save after 800ms of inactivity for registered users
    if (geminiSaveTimer.current) clearTimeout(geminiSaveTimer.current);
    geminiSaveTimer.current = setTimeout(async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        const response = await fetch("/api/key", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${currentSession?.access_token || ""}`
          },
          body: JSON.stringify({ apiKey: val })
        });
        if (!response.ok) setModelsError("Could not save the API key. Check your connection and try again.");
      } catch (e) {
        console.error("Error saving API Key securely:", e);
      }
    }, 800);
  };

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    setHasSavedModel(true);
    savePreferredGeminiModel(isDemo, userId, modelId);
  };

  const handleSignOut = async () => {
    if (isDemo) {
      clearPreferredGeminiModel(true, null);
      clearCachedGeminiModels(true, null);
      sessionStorage.removeItem("decdo-demo-gemini-key");
      window.dispatchEvent(new Event("decdo-exit-demo"));
      return;
    }
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Sign out error:", e);
    }
    setCloudDisplayName(null);
    localStorage.removeItem("decdo-tasks");
    localStorage.removeItem("decdo-focus-stats");
    localStorage.removeItem("decdo-gemini-key");
  };

  // Extract display name and initials from email username or custom display name
  const getProfileDetails = (email: string | null) => {
    if (cloudDisplayName) {
      const parts = cloudDisplayName.trim().split(/\s+/);
      const initials = parts.length >= 2
        ? parts[0].charAt(0).toUpperCase() + parts[parts.length - 1].charAt(0).toUpperCase()
        : cloudDisplayName.substring(0, 2).toUpperCase();
      return { name: cloudDisplayName, initials };
    }

    if (!email) return { name: "Guest User", initials: "U" };
    const username = email.split("@")[0];
    const parts = username.split(/[._-]/);

    if (parts.length >= 2) {
      const firstName = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
      const lastName = parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
      return {
        name: `${firstName} ${lastName}`,
        initials: parts[0].charAt(0).toUpperCase() + parts[1].charAt(0).toUpperCase()
      };
    }

    const capitalized = username.charAt(0).toUpperCase() + username.slice(1);
    return { name: capitalized, initials: username.charAt(0).toUpperCase() };
  };

  const profile = getProfileDetails(userEmail);
  const initials = profile.initials;
  const displayName = profile.name;

  const [stats, setStats] = useState({
    streak: 0,
    focusTimeToday: 0,
    completedTasks: 0,
    totalTasks: 0,
    weeklyStats: [] as { day: string; mins: number }[]
  });

  const loadStats = useCallback(() => {
    // Tasks
    const tasksStr = localStorage.getItem("decdo-tasks");
    let completed = 0;
    let total = 0;
    if (tasksStr) {
      try {
        const tasks = JSON.parse(tasksStr) as Array<{ completed?: boolean }>;
        total = tasks.length;
        completed = tasks.filter((t) => Boolean(t.completed)).length;
      } catch (e) {
        console.error(e);
      }
    }

    // Focus stats — real data only, calculated using Duolingo rules
    const statsStr = localStorage.getItem("decdo-focus-stats");
    let focusStats = { streak: 0, lastActiveDate: "", dailyMinutes: {} as Record<string, number> };

    if (statsStr) {
      try {
        focusStats = JSON.parse(statsStr);
      } catch (e) {
        console.error(e);
      }
    }

    const computed = calculateDuolingoStreak(focusStats.dailyMinutes || {});
    const focusTimeToday = computed.todayMinutes;

    const daysOfWeek = ["S", "M", "T", "W", "T", "F", "S"];
    const weeklyTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = formatLocalDate(d);
      const dayName = daysOfWeek[d.getDay()];
      const mins = focusStats.dailyMinutes?.[dateStr] || 0;
      weeklyTrend.push({ day: dayName, mins });
    }

    setStats({
      streak: computed.streak,
      focusTimeToday,
      completedTasks: completed,
      totalTasks: total,
      weeklyStats: weeklyTrend
    });
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      loadStats();
    }, 0);
    window.addEventListener("decdo-stats-updated", loadStats);
    window.addEventListener("storage", loadStats);
    return () => {
      clearTimeout(initTimer);
      window.removeEventListener("decdo-stats-updated", loadStats);
      window.removeEventListener("storage", loadStats);
    };
  }, [loadStats]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      loadStats();
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, loadStats]);

  return (
    <motion.div
      initial={{ width: 48 }}
      animate={{ width: isOpen ? 380 : 48 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="h-screen bg-sidebar border-r border-sidebar-border flex flex-col justify-between flex-shrink-0 text-sidebar-foreground theme-transition select-none z-40 relative shadow-2xl overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {isOpen ? (
          /* 1. Open State Layout (Width 380px) */
          <motion.div
            key="open-sidebar"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="w-[380px] p-6 flex flex-col justify-between h-full overflow-hidden"
          >
            {/* Header (Stay fixed at top) */}
            <div className="flex items-center justify-between flex-shrink-0 pb-4 border-b border-white/5">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-sidebar-foreground uppercase">Control Center</h2>
                <p className="text-[10px] text-sidebar-foreground/70 uppercase font-bold tracking-wider mt-0.5">Workspace Management</p>
              </div>
              <div className="flex items-center gap-2">
                {isDemo && (
                  <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/30 text-amber-400">
                    Demo
                  </span>
                )}
              <button
                onClick={onToggle}
                className="h-9 w-9 rounded-lg hover:bg-white/5 border border-white/5 hover:border-white/15 flex items-center justify-center cursor-pointer transition-colors text-sidebar-foreground/75 hover:text-sidebar-foreground"
                title="Collapse Sidebar"
              >
                <PanelLeftClose size={18} />
              </button>
              </div>
            </div>

            {/* Scrollable Center Content Area */}
            <div className="flex-1 overflow-y-auto scrollbar-none pr-1 py-4 flex flex-col gap-6">

              {/* SECTION 1: DASHBOARD, STREAK, AND GRAPH */}
              <div className="relative overflow-hidden rounded-2xl bg-black/20 border border-white/5 p-4 flex flex-col gap-3.5 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
                      <Flame size={16} className="text-orange-500 fill-orange-500 animate-pulse" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-sidebar-foreground block">{stats.streak} Day Streak</span>
                      <span className="text-[9px] text-sidebar-foreground/70 uppercase font-bold tracking-wider">Focus Streak</span>
                    </div>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full theme-transition border ${
                    stats.streak > 0 || stats.focusTimeToday > 0
                      ? "text-primary bg-primary/10 border-primary/20"
                      : "text-sidebar-foreground/70 bg-white/5 border-white/10"
                  }`}>
                    {stats.streak > 0 || stats.focusTimeToday > 0 ? "Active" : "Ready"}
                  </span>
                </div>

                {/* Micro Stats Grid */}
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <div className="bg-white/5 border border-white/5 p-2 rounded-xl text-center">
                    <span className="text-[9px] text-sidebar-foreground/70 uppercase font-bold block">Focus Time Today</span>
                    <span className="text-sm font-extrabold text-sidebar-foreground">{stats.focusTimeToday} mins</span>
                  </div>
                  <div className="bg-white/5 border border-white/5 p-2 rounded-xl text-center">
                    <span className="text-[9px] text-sidebar-foreground/70 uppercase font-bold block">Tasks Done</span>
                    <span className="text-sm font-extrabold text-sidebar-foreground">{stats.completedTasks} / {stats.totalTasks}</span>
                  </div>
                </div>

                {/* Weekly Focus Trend Bar Graph */}
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <BarChart2 size={12} className="text-sidebar-foreground/70" />
                      <span className="text-[9px] text-sidebar-foreground/70 uppercase font-bold tracking-wider">Weekly Focus Trend</span>
                    </div>
                    <span className="text-[9px] text-sidebar-foreground/70 font-semibold">Last 7 days</span>
                  </div>
                  <div className="flex items-end justify-between h-24 px-2.5 bg-black/15 rounded-xl border border-white/5 pt-5 pb-2 gap-1">
                    {(() => {
                      const maxVal = Math.max(...stats.weeklyStats.map(s => s.mins), 60);
                      return stats.weeklyStats.map((item, idx) => {
                        const heightPercent = item.mins > 0 ? Math.max(8, Math.round((item.mins / maxVal) * 100)) : 0;
                        const isToday = idx === stats.weeklyStats.length - 1;
                        return (
                          <div
                            key={idx}
                            title={`${item.mins} mins`}
                            className="flex flex-col items-center justify-end gap-1.5 flex-1 h-full group"
                          >
                            {/* Bar track gives percentage heights a real pixel height to resolve against */}
                            <div className="relative flex-1 w-full flex items-end justify-center min-h-0">
                              <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-card border border-border px-1.5 py-0.5 rounded text-[8px] font-bold transition-transform text-foreground z-20 whitespace-nowrap shadow-md">
                                {item.mins}m
                              </span>
                              <div
                                className={`w-3 rounded-t transition-all duration-300 theme-transition ${
                                  item.mins > 0
                                    ? "bg-primary/70 group-hover:bg-primary shadow-sm shadow-primary/20"
                                    : "bg-white/10 group-hover:bg-white/20"
                                }`}
                                style={{ height: item.mins > 0 ? `${heightPercent}%` : "4px", minHeight: "4px" }}
                              />
                            </div>
                            <span className={`text-[9px] font-bold transition-colors leading-none ${isToday ? "text-primary" : "text-muted-foreground"}`}>
                              {item.day}
                            </span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Demo Mode Opaque Layer: "Need Sign Up" */}
                {isDemo && (
                  <div
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent("decdo-open-auth", { detail: { mode: "register" } }));
                    }}
                    className="absolute inset-0 z-20 bg-black/75 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all hover:bg-black/65 select-none"
                    title="Click to sign up and unlock Focus Streaks"
                  >
                    <div className="px-3.5 py-1.5 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-300 font-bold text-xs flex items-center gap-1.5 shadow-md">
                      <Lock size={13} />
                      <span className="uppercase tracking-wider text-[11px] font-black">Need Sign Up</span>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: THEMES & COLOR PICKER */}
              <div className="flex flex-col gap-3 flex-shrink-0">
                <h3 className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Appearance Themes</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {(Object.keys(themes) as ThemeType[]).map((themeKey) => {
                    const config = themes[themeKey];
                    const isActive = theme === themeKey;
                    return (
                      <button
                        key={themeKey}
                        onClick={() => setTheme(themeKey)}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between relative overflow-hidden cursor-pointer ${
                          isActive
                            ? "border-primary ring-2 ring-primary/40 bg-foreground/10"
                            : "border-border hover:border-foreground/20 bg-foreground/5 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <span className="text-xs font-bold text-foreground mb-2">{config.name}</span>
                        <div
                          className="w-full h-6 rounded-lg mb-2 border border-border shadow-inner"
                          style={{ background: config.backgroundCSS }}
                        />
                        <div className="flex items-center gap-1">
                          {config.palette.map((color, idx) => (
                            <span
                              key={idx}
                              className="h-2 w-2 rounded-full border border-black/10"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Accent Color dots */}
                <div className="flex flex-col gap-2 mt-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Highlight Color</span>
                  <div className="flex flex-wrap gap-2.5 p-3 rounded-xl bg-foreground/5 border border-border">
                    {themes[theme].palette.map((color) => {
                      const isSelected = accent.toLowerCase() === color.toLowerCase();
                      const isLight = ["#fffffa", "#d5dddf", "#c2e8ff", "#e5c9d7"].includes(color.toLowerCase());
                      return (
                        <button
                          key={color}
                          onClick={() => setAccent(color)}
                          className={`h-7 w-7 rounded-full border flex items-center justify-center cursor-pointer transition-all hover:scale-115 active:scale-95 ${isSelected ? "border-white scale-105 shadow-lg" : "border-white/10 hover:border-white/20"
                            }`}
                          style={{
                            backgroundColor: color,
                            boxShadow: isSelected ? `0 0 8px ${color}` : undefined
                          }}
                          title={color}
                        >
                          {isSelected && (
                            <Check
                              size={12}
                              className={isLight ? "text-black font-extrabold" : "text-white font-extrabold"}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SECTION 3: GEMINI API KEY */}
              <div className="flex flex-col gap-3 flex-shrink-0">
                <h3 className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Gemini API Key</h3>

                <div className="flex flex-col gap-2 bg-foreground/5 border border-border p-3 rounded-2xl">
                  {/* Gemini API Key Row */}
                  <div className="flex flex-col gap-1.5 p-2 rounded-xl hover:bg-foreground/5 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                          <Flame size={14} className="text-purple-500" />
                        </div>
                        <span className="text-xs font-bold text-foreground">Gemini AI Key</span>
                      </div>
                      <button
                        onClick={() => setShowGeminiKey(!showGeminiKey)}
                        className="text-[9px] font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none border-none bg-transparent"
                      >
                        {showGeminiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      type="text"
                      name="gemini-api-key"
                      id="gemini-api-key"
                      autoComplete="off"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-bitwarden-ignore="true"
                      value={geminiKey}
                      onChange={(e) => handleGeminiKeyChange(e.target.value)}
                      placeholder="AI_KEY..."
                      className="w-full bg-foreground/5 border border-border px-3 py-1.5 rounded-lg text-xs outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground/40"
                      style={{
                        WebkitTextSecurity: showGeminiKey ? "none" : "disc"
                      } as React.CSSProperties}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <label htmlFor="gemini-model" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        AI Model
                      </label>
                      <button
                        type="button"
                        onClick={() => void loadAvailableModels(isDemo ? geminiKey : undefined)}
                        disabled={!geminiKey.trim() || modelsLoading}
                        className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <RefreshCw size={11} className={modelsLoading ? "animate-spin" : ""} />
                        {modelsLoading ? "Testing models…" : "Test models"}
                      </button>
                    </div>
                    <select
                      id="gemini-model"
                      name="gemini-model"
                      value={selectedModel}
                      onChange={(e) => handleModelChange(e.target.value)}
                      disabled={!geminiKey.trim() || modelsLoading || availableModels.length === 0}
                      className="w-full bg-background border border-border px-3 py-2 rounded-lg text-xs outline-none focus:border-primary/50 text-foreground disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {availableModels.length === 0 ? (
                        <option value={selectedModel}>
                          {modelsLoading
                            ? "Testing available models…"
                            : !geminiKey.trim()
                              ? "Enter an API key first"
                              : modelsError
                                ? "No models passed the test"
                                : hasSavedModel
                                  ? selectedModel
                                  : "Click Test models to check availability"}
                        </option>
                      ) : (
                        availableModels.map((model) => (
                          <option key={model.id} value={model.id}>{model.name}</option>
                        ))
                      )}
                    </select>
                    <span className="text-[9px] text-muted-foreground leading-relaxed">
                      Tests each model with a short text prompt (up to 8 output tokens) and uses a small amount of Gemini quota.
                    </span>
                    {modelsError && <span role="status" className="text-[10px] text-red-400 leading-relaxed">{modelsError}</span>}
                  </div>
                </div>
              </div>

              {/* SECTION 4: PERSONAL BIO & AI MATRIX CONTEXT */}
              <div className="flex flex-col gap-3 flex-shrink-0">
                <h3 className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">AI Context & Priorities</h3>

                <div className="bg-foreground/5 border border-border p-3 rounded-2xl flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-foreground">Personal Bio & Role</span>
                    <span className="text-[10px] text-muted-foreground leading-relaxed">
                      Describe your role, projects, and priorities. The AI uses this context to accurately sort your tasks into the Eisenhower Matrix.
                    </span>
                  </div>

                  <textarea
                    ref={bioTextareaRef}
                    rows={3}
                    value={userBio}
                    onChange={(e) => handleBioChange(e.target.value)}
                    aria-describedby="user-bio-word-limit"
                    placeholder="e.g. Senior frontend developer preparing for product launch next Friday. Main priorities: high-priority bug fixes & API integration. Low priority: documentation."
                    className="w-full min-h-[84px] max-h-80 bg-foreground/5 border border-border p-2.5 rounded-xl text-xs outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground/40 resize-none font-sans leading-relaxed"
                  />
                  <span id="user-bio-word-limit" className={`text-[10px] text-right ${bioWordCount >= MAX_BIO_WORDS ? "text-primary" : "text-muted-foreground"}`}>
                    {bioWordCount} / {MAX_BIO_WORDS} words
                  </span>
                </div>
              </div>

              {/* SECTION 5: DATA & HISTORY */}
              <div className="flex flex-col gap-3 flex-shrink-0">
                <h3 className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Chat & Data</h3>

                <div className="flex flex-col gap-2 bg-foreground/5 border border-border p-3 rounded-2xl">
                  {/* Clear Chat Row */}
                  <div className="flex items-center justify-between p-2 rounded-xl hover:bg-foreground/5 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                        <Trash2 size={14} className="text-red-400" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-foreground block">Clear Chat History</span>
                        <span className="text-[9px] text-muted-foreground block">Wipe AI & human conversation logs</span>
                      </div>
                    </div>

                    <button
                      onClick={handleClearChatHistory}
                      className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-[10px] font-bold uppercase rounded-lg transition-colors cursor-pointer"
                    >
                      {clearedNotice ? "Cleared!" : "Clear"}
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* SECTION 5: ACCOUNT SETTINGS & PROFILE (Fixed at bottom) */}
            <div className="flex flex-col gap-3.5 border-t border-border pt-4 mt-auto flex-shrink-0">
              <div className="flex items-center justify-between bg-foreground/5 border border-border p-3 rounded-xl">
                {/* Initials Avatar */}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div
                      className="h-10 w-10 rounded-full bg-gradient-to-tr from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-extrabold text-sm border border-border shadow-md theme-transition select-none"
                    >
                      {initials}
                    </div>
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-sidebar flex items-center justify-center" />
                  </div>

                  {/* User details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-foreground truncate">
                        {displayName}
                      </span>
                      <ShieldCheck size={13} className="text-primary theme-transition" />
                    </div>
                    <span className="text-[9px] text-muted-foreground block truncate">
                      {userEmail}
                    </span>
                  </div>
                </div>

                {/* Log Out / Exit Demo Action Button */}
                <button
                  onClick={handleSignOut}
                  className="h-8 w-8 rounded-lg hover:bg-foreground/5 border border-border flex items-center justify-center cursor-pointer transition-colors text-muted-foreground hover:text-foreground"
                  title={isDemo ? "Exit Demo to Landing Page" : "Log Out"}
                >
                  <LogOut size={15} />
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          /* 2. Collapsed State Layout (Width 48px) */
          <motion.div
            key="closed-sidebar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="w-12 h-full py-6 flex flex-col justify-between items-center"
          >
            {/* Open Button at Top */}
            <button
              onClick={onToggle}
              className="h-8 w-8 rounded-full hover:bg-foreground/10 transition-colors flex items-center justify-center cursor-pointer text-muted-foreground hover:text-foreground"
              title="Expand Sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>

            {/* Centered Avatar (ppf) at Bottom */}
            <button
              onClick={onToggle}
              className="relative h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-extrabold text-xs border border-white/10 shadow-lg hover:scale-105 transition-all theme-transition cursor-pointer select-none"
              title="Open Controls & Settings"
            >
              {initials}
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 border-2 border-sidebar flex items-center justify-center" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
