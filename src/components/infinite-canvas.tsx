"use client";

import React, { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from "react";
import { ZoomIn, ZoomOut, Maximize2, Sparkles } from "lucide-react";
import { CanvasTile } from "./canvas-tile";
import { WorkspaceLoader } from "./workspace-loader";
import { supabase } from "@/lib/supabase";
import { calculateDuolingoStreak, formatLocalDate, FocusStats } from "@/lib/streak";
import { playAlertSound, sendPomodoroNotification, AlertSoundType } from "@/lib/sound-notifications";
import { useTheme, themes, ThemeType } from "@/lib/theme-context";
import { limitBioWords } from "@/lib/user-bio";
import { getPreferredGeminiModel } from "@/lib/gemini-model-cache";

export interface ActionItem {
  id: string;
  name: string;
  status: "pending" | "executing" | "success" | "skipped";
}

export interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  actions?: ActionItem[];
  isTyping?: boolean;
  timestamp: Date;
  modelUsed?: string;
}

export interface TodoTask {
  id: string;
  text: string;
  completed: boolean;
  urgent: boolean;
  important: boolean;
  pinned: boolean;
}

export interface PomodoroState {
  timeRemaining: number;
  isRunning: boolean;
  mode: "focus" | "break" | "long-break";
  totalDuration: number;
  focusDuration: number;
  breakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  completedCycles: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
}

interface WidgetData {
  id: string;
  type: "pomodoro" | "todo" | "scratchpad" | "agent-chat" | "media";
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isFocused: boolean;
  gridCol: number;
  gridRow: number;
  isDragging?: boolean;
}

export interface InfiniteCanvasRef {
  focusWidget: (id: string) => void;
  resetCanvas: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  focusChatWidget: () => void;
  handleAgentCommand: (message: string) => void;
}

interface InfiniteCanvasProps {
  isDemo?: boolean;
}

export const InfiniteCanvas = forwardRef<InfiniteCanvasRef, InfiniteCanvasProps>(({ isDemo = false }, ref) => {
  const { theme, accent } = useTheme();
  const [pan, setPan] = useState({ x: 120, y: 100 });
  const [zoom, setZoom] = useState(1.0);
  const [isPanning, setIsPanning] = useState(false);
  const [isWheelActive, setIsWheelActive] = useState(false);
  const wheelEndTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mousePosRef = useRef<{ x: number; y: number; isInside: boolean }>({ x: 0, y: 0, isInside: false });
  const [widgets, setWidgets] = useState<WidgetData[]>([
    { id: "pomo-1", type: "pomodoro", title: "Focus Timer", x: 150, y: 100, width: 468, height: 455, isFocused: false, gridCol: 1, gridRow: 1 },
    { id: "todo-1", type: "todo", title: "Priority Todo List", x: 750, y: 100, width: 624, height: 680, isFocused: false, gridCol: 2, gridRow: 1 },
    { id: "agent-chat-1", type: "agent-chat", title: "Assistant", x: 150, y: 585, width: 572, height: 552, isFocused: true, gridCol: 1, gridRow: 2 },
    { id: "media-1", type: "media", title: "Ambient Player", x: 750, y: 585, width: 520, height: 430, isFocused: false, gridCol: 2, gridRow: 2 },
  ]);

  const widgetsRef = useRef<WidgetData[]>(widgets);
  useEffect(() => {
    widgetsRef.current = widgets;
  }, [widgets]);

  // Demo-mode default tasks (session-only, never persisted)
  const DEMO_DEFAULT_TASKS: TodoTask[] = [
    { id: "demo-1", text: "Set up your workspace layout", completed: false, urgent: true, important: true, pinned: true },
    { id: "demo-2", text: "Try the AI assistant below", completed: false, urgent: true, important: false, pinned: false },
    { id: "demo-3", text: "Explore the Pomodoro timer", completed: false, urgent: false, important: true, pinned: false },
    { id: "demo-4", text: "Check out ambient music player", completed: false, urgent: false, important: false, pinned: false },
  ];

  // Lifted States for Widgets
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "msg-initial",
      sender: "ai",
      text: "Hello! I am your AI Workspace Assistant. I can control your Focus Timer, manage your Priority Todo List, zoom, recenter, or resize widgets. What are you thinking of working on today?",
      timestamp: new Date()
    }
  ]);
  const messagesRef = useRef<Message[]>(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  const [todoTasks, setTodoTasks] = useState<TodoTask[]>(isDemo ? [
    { id: "demo-1", text: "Set up your workspace layout", completed: false, urgent: true, important: true, pinned: true },
    { id: "demo-2", text: "Try the AI assistant below", completed: false, urgent: true, important: false, pinned: false },
    { id: "demo-3", text: "Explore the Pomodoro timer", completed: false, urgent: false, important: true, pinned: false },
    { id: "demo-4", text: "Check out ambient music player", completed: false, urgent: false, important: false, pinned: false },
  ] : []);
  const [pinnedLimitToast, setPinnedLimitToast] = useState(""); // Bug #5: notify user of pin limit
  // Demo toast for blocked features
  const [demoBlockToast, setDemoBlockToast] = useState("");
  const showDemoToast = (msg: string) => {
    setDemoBlockToast(msg);
    setTimeout(() => setDemoBlockToast(""), 3500);
  };
  const isInitialMount = useRef(true);

  const [userId, setUserId] = useState<string | null>(null);
  const [isCloudStateLoaded, setIsCloudStateLoaded] = useState(false);

  // References to keep track of loaded state and prevent redundant DB calls or overwriting cloud data
  const loadedUserIdRef = useRef<string | null>(null);
  const dbTasksRef = useRef<TodoTask[] | null>(null);
  const dbWidgetsRef = useRef<WidgetData[] | null>(null);
  const dbMessagesRef = useRef<Message[] | null>(null);

  const messagesSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tasksSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const widgetsSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load profile state from Supabase on login or initial session load
  const loadCloudProfile = useCallback(async (user: { id: string }) => {
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error loading user profile:", error.message || error.details || error.hint || error);
      }

      if (data) {
        // 1. Sync tasks (accept empty array [] as valid task list)
        if (Array.isArray(data.tasks)) {
          dbTasksRef.current = data.tasks;
          setTodoTasks(data.tasks);
          localStorage.setItem("decdo-tasks", JSON.stringify(data.tasks));
        } else {
          const saved = localStorage.getItem("decdo-tasks");
          if (saved) {
            try {
              const parsed = JSON.parse(saved);
              dbTasksRef.current = parsed;
              setTodoTasks(parsed);
              await supabase.from("user_profiles").update({ tasks: parsed }).eq("id", user.id);
            } catch (e) { }
          } else {
            const defaultTasks = [
              { id: "task-1", text: "Create workspace layout", completed: true, urgent: true, important: true, pinned: true },
              { id: "task-2", text: "Develop dynamic tiling flow", completed: false, urgent: true, important: true, pinned: true },
              { id: "task-3", text: "Try the AI Assistant", completed: false, urgent: false, important: true, pinned: false },
              { id: "task-4", text: "Submit quarterly report ASAP", completed: false, urgent: true, important: false, pinned: false },
              { id: "task-5", text: "Read productivity articles", completed: false, urgent: false, important: false, pinned: false }
            ];
            dbTasksRef.current = defaultTasks;
            setTodoTasks(defaultTasks);
            localStorage.setItem("decdo-tasks", JSON.stringify(defaultTasks));
            await supabase.from("user_profiles").update({ tasks: defaultTasks }).eq("id", user.id);
          }
        }

        // 2. Sync widgets (auto-migrate 'Agent Chats' to 'Assistant')
        if (Array.isArray(data.widgets) && data.widgets.length > 0) {
          const migrated = (data.widgets as WidgetData[]).map((w) =>
            w.type === "agent-chat" && (w.title === "Agent Chats" || !w.title)
              ? { ...w, title: "Assistant" }
              : w
          );
          dbWidgetsRef.current = migrated;
          setWidgets(migrated);
        } else {
          dbWidgetsRef.current = widgets;
          await supabase.from("user_profiles").update({ widgets }).eq("id", user.id);
        }

        // 3. Sync focus stats & recalculate Duolingo streak
        let focusStatsObj: FocusStats = { streak: 0, lastActiveDate: "", dailyMinutes: {} };
        if (data.focus_stats) {
          focusStatsObj = data.focus_stats;
        } else {
          const localStats = localStorage.getItem("decdo-focus-stats");
          if (localStats) {
            try { focusStatsObj = JSON.parse(localStats); } catch (e) { }
          }
        }
        const computed = calculateDuolingoStreak(focusStatsObj.dailyMinutes || {});
        focusStatsObj.streak = computed.streak;
        focusStatsObj.lastActiveDate = computed.lastActiveDate;

        localStorage.setItem("decdo-focus-stats", JSON.stringify(focusStatsObj));
        window.dispatchEvent(new Event("decdo-stats-updated"));
        await supabase.from("user_profiles").update({ focus_stats: focusStatsObj }).eq("id", user.id);

        // 4. Sync Pomodoro/Focus settings
        if (data.pomo_settings) {
          localStorage.setItem("decdo-pomo-settings", JSON.stringify(data.pomo_settings));
          if (data.pomo_settings.animationType) {
            localStorage.setItem("decdo-pomo-animation", data.pomo_settings.animationType);
            window.dispatchEvent(new CustomEvent("decdo-pomo-animation-change", { detail: data.pomo_settings.animationType }));
          }
          setPomoState((prev) => ({
            ...prev,
            focusDuration: data.pomo_settings.focusDuration ?? 25 * 60,
            breakDuration: data.pomo_settings.breakDuration ?? 5 * 60,
            longBreakDuration: data.pomo_settings.longBreakDuration ?? 15 * 60,
            longBreakInterval: data.pomo_settings.longBreakInterval ?? 4,
            autoStartBreaks: data.pomo_settings.autoStartBreaks ?? false,
            autoStartFocus: data.pomo_settings.autoStartFocus ?? false,
            timeRemaining: prev.mode === "focus" ? (data.pomo_settings.focusDuration ?? 25 * 60) : prev.timeRemaining,
            totalDuration: prev.mode === "focus" ? (data.pomo_settings.focusDuration ?? 25 * 60) : prev.totalDuration,
          }));
        }

        // 5. Sync Media settings & custom saved links
        if (data.media_settings) {
          localStorage.setItem("decdo-media-settings", JSON.stringify(data.media_settings));
          window.dispatchEvent(new Event("decdo-media-settings-reloaded"));
        }
        const profileWithLinks = data as typeof data & { saved_media_links?: unknown };
        if (profileWithLinks.saved_media_links) {
          localStorage.setItem("decdo-custom-media-links", JSON.stringify(profileWithLinks.saved_media_links));
          window.dispatchEvent(new Event("decdo-media-settings-reloaded"));
        }

        // 6. Sync Todo view settings
        if (data.todo_settings) {
          localStorage.setItem("decdo-todo-settings", JSON.stringify(data.todo_settings));
          window.dispatchEvent(new Event("decdo-todo-settings-reloaded"));
        }

        // 7. Sync chat history
        if (Array.isArray(data.chat_messages) && data.chat_messages.length > 0) {
          dbMessagesRef.current = data.chat_messages;
          setMessages(data.chat_messages);
        }
      }
    } catch (err) {
      console.error("Error in loadCloudProfile:", err);
    } finally {
      setIsCloudStateLoaded(true);
      loadedUserIdRef.current = user.id;
    }
  }, []);

  // Handle auth state changes and initial session load
  useEffect(() => {
    // In demo mode: skip ALL Supabase auth listeners and cloud sync.
    // Mark as loaded immediately so the workspace renders without waiting.
    if (isDemo) {
      setIsCloudStateLoaded(true);
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);

      if (!user) {
        setIsCloudStateLoaded(false);
        loadedUserIdRef.current = null;
        dbTasksRef.current = null;
        dbWidgetsRef.current = null;
        dbMessagesRef.current = null;
        return;
      }

      // Load cloud profile whenever a user session is active and not yet loaded for this user
      if (user && loadedUserIdRef.current !== user.id) {
        await loadCloudProfile(user);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadCloudProfile]);

  // Listen to Pomo, Media, and Todo settings change events to push to Supabase
  useEffect(() => {
    // In demo mode: never sync settings to Supabase
    if (isDemo || !userId || !isCloudStateLoaded) return;

    const handlePomoSettingsChange = () => {
      const stored = localStorage.getItem("decdo-pomo-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          supabase
            .from("user_profiles")
            .update({ pomo_settings: parsed, updated_at: new Date().toISOString() })
            .eq("id", userId)
            .then(
              ({ error }) => {
                if (error) console.warn("Error saving pomo settings:", error.message);
              },
              (err) => console.warn("Error saving pomo settings:", err)
            );
        } catch (e) { }
      }
    };

    const handleMediaSettingsChange = () => {
      const stored = localStorage.getItem("decdo-media-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          supabase
            .from("user_profiles")
            .update({ media_settings: parsed, updated_at: new Date().toISOString() })
            .eq("id", userId)
            .then(
              ({ error }) => {
                if (error) console.warn("Error saving media settings:", error.message);
              },
              (err) => console.warn("Error saving media settings:", err)
            );
        } catch (e) { }
      }
    };

    const handleTodoSettingsChange = () => {
      const stored = localStorage.getItem("decdo-todo-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          supabase
            .from("user_profiles")
            .update({ todo_settings: parsed, updated_at: new Date().toISOString() })
            .eq("id", userId)
            .then(
              ({ error }) => {
                if (error) console.warn("Error saving todo settings:", error.message);
              },
              (err) => console.warn("Error saving todo settings:", err)
            );
        } catch (e) { }
      }
    };

    window.addEventListener("decdo-pomo-settings-changed", handlePomoSettingsChange);
    window.addEventListener("decdo-media-settings-changed", handleMediaSettingsChange);
    window.addEventListener("decdo-todo-settings-changed", handleTodoSettingsChange);

    return () => {
      window.removeEventListener("decdo-pomo-settings-changed", handlePomoSettingsChange);
      window.removeEventListener("decdo-media-settings-changed", handleMediaSettingsChange);
      window.removeEventListener("decdo-todo-settings-changed", handleTodoSettingsChange);
    };
  }, [userId, isCloudStateLoaded]);

  const handleClearChatHistory = useCallback(async () => {
    const initialMsgs: Message[] = [
      {
        id: `msg-initial-${Date.now()}`,
        sender: "ai",
        text: "Hello! I am your AI Workspace Assistant. I can control your Focus Timer, manage your Priority Todo List, zoom, recenter, or resize widgets. What are you thinking of working on today?",
        timestamp: new Date()
      }
    ];
    setMessages(initialMsgs);
    dbMessagesRef.current = initialMsgs;
    if (userId) {
      try {
        await supabase
          .from("user_profiles")
          .update({ chat_messages: initialMsgs, updated_at: new Date().toISOString() })
          .eq("id", userId);
      } catch (e) {
        console.error("Error clearing chat messages in cloud:", e);
      }
    }
  }, [userId]);

  useEffect(() => {
    const handleClearEvent = () => {
      handleClearChatHistory();
    };
    window.addEventListener("decdo-clear-chat-history", handleClearEvent);
    return () => {
      window.removeEventListener("decdo-clear-chat-history", handleClearEvent);
    };
  }, [handleClearChatHistory, userId]);

  // Sync custom media links to DB — registered independently of isCloudStateLoaded
  useEffect(() => {
    // In demo mode: never sync custom media links (block entirely)
    if (isDemo || !userId) return;
    const handleSaveCustomMediaLinks = async (e: Event) => {
      const links = (e as CustomEvent).detail;
      localStorage.setItem("decdo-custom-media-links", JSON.stringify(links));
      try {
        await supabase
          .from("user_profiles")
          .update({ saved_media_links: links, updated_at: new Date().toISOString() })
          .eq("id", userId);
      } catch (err) {
        console.error("Error syncing custom media links:", err);
      }
    };
    window.addEventListener("decdo-save-custom-media-links", handleSaveCustomMediaLinks);
    return () => window.removeEventListener("decdo-save-custom-media-links", handleSaveCustomMediaLinks);
  }, [userId]);

  // Debounced Sync for chat messages to Supabase (waits until AI completes typing)
  useEffect(() => {
    if (isDemo || !userId || !isCloudStateLoaded) return;
    if (dbMessagesRef.current === messages) return;

    // Do not sync while any message is currently typing (streaming characters)
    const isAnyMessageTyping = messages.some(m => m.isTyping);
    if (isAnyMessageTyping) return;

    if (messagesSyncTimerRef.current) clearTimeout(messagesSyncTimerRef.current);

    messagesSyncTimerRef.current = setTimeout(() => {
      dbMessagesRef.current = messages;
      supabase
        .from("user_profiles")
        .update({ chat_messages: messages, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .then(
          ({ error }) => {
            if (error) console.warn("Error syncing chat messages:", error.message);
          },
          (err) => console.warn("Error syncing chat messages:", err)
        );
    }, 600);

    return () => {
      if (messagesSyncTimerRef.current) clearTimeout(messagesSyncTimerRef.current);
    };
  }, [messages, userId, isCloudStateLoaded]);

  // Debounced Sync for tasks to Supabase & localStorage
  useEffect(() => {
    // In demo mode: tasks are session-only, never persisted anywhere
    if (isDemo || !userId || !isCloudStateLoaded) return;
    if (dbTasksRef.current === todoTasks) return;

    localStorage.setItem("decdo-tasks", JSON.stringify(todoTasks));
    window.dispatchEvent(new Event("decdo-stats-updated"));

    if (tasksSyncTimerRef.current) clearTimeout(tasksSyncTimerRef.current);

    tasksSyncTimerRef.current = setTimeout(() => {
      dbTasksRef.current = todoTasks;
      supabase
        .from("user_profiles")
        .update({ tasks: todoTasks, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .then(
          ({ error }) => {
            if (error) console.warn("Error syncing tasks:", error.message);
          },
          (err) => console.warn("Error syncing tasks:", err)
        );
    }, 400);

    return () => {
      if (tasksSyncTimerRef.current) clearTimeout(tasksSyncTimerRef.current);
    };
  }, [todoTasks, userId, isCloudStateLoaded]);

  // Debounced Sync for widgets positions to Supabase
  useEffect(() => {
    if (isDemo || !userId || !isCloudStateLoaded) return;
    if (widgets.length === 0) return;
    if (dbWidgetsRef.current === widgets) return;

    if (widgetsSyncTimerRef.current) clearTimeout(widgetsSyncTimerRef.current);

    widgetsSyncTimerRef.current = setTimeout(() => {
      dbWidgetsRef.current = widgets;
      supabase
        .from("user_profiles")
        .update({ widgets, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .then(
          ({ error }) => {
            if (error) console.warn("Error syncing widgets:", error.message);
          },
          (err) => console.warn("Error syncing widgets:", err)
        );
    }, 500);

    return () => {
      if (widgetsSyncTimerRef.current) clearTimeout(widgetsSyncTimerRef.current);
    };
  }, [widgets, userId, isCloudStateLoaded]);

  const [pomoState, setPomoState] = useState<PomodoroState>({
    timeRemaining: 25 * 60,
    isRunning: false,
    mode: "focus",
    totalDuration: 25 * 60,
    focusDuration: 25 * 60,
    breakDuration: 5 * 60,
    longBreakDuration: 15 * 60,
    longBreakInterval: 4,
    completedCycles: 0,
    autoStartBreaks: false,
    autoStartFocus: false,
  });
  const [activePomoTaskId, setActivePomoTaskId] = useState<string | null>(null);
  const lastRecordedCycleRef = useRef(0);

  // Record completed focus session side-effect (both local & cloud)
  useEffect(() => {
    if (pomoState.completedCycles > lastRecordedCycleRef.current) {
      const newlyCompleted = pomoState.completedCycles - lastRecordedCycleRef.current;
      lastRecordedCycleRef.current = pomoState.completedCycles;
      const focusMins = Math.max(1, Math.round(pomoState.focusDuration / 60)) * newlyCompleted;

      const statsStr = localStorage.getItem("decdo-focus-stats");
      let stats: FocusStats = { streak: 0, lastActiveDate: "", dailyMinutes: {} };

      if (statsStr) {
        try {
          stats = JSON.parse(statsStr);
        } catch (e) {
          console.error(e);
        }
      }

      const currentDateStr = formatLocalDate(new Date());
      stats.dailyMinutes = stats.dailyMinutes || {};
      stats.dailyMinutes[currentDateStr] = (stats.dailyMinutes[currentDateStr] || 0) + focusMins;

      // Calculate Duolingo streak dynamically based on daily minutes history
      const computed = calculateDuolingoStreak(stats.dailyMinutes);
      stats.streak = computed.streak;
      // In demo mode: streak feature is muted/disabled, never persist focus stats
      if (!isDemo) {
        localStorage.setItem("decdo-focus-stats", JSON.stringify(stats));
        window.dispatchEvent(new Event("decdo-stats-updated"));

        if (userId) {
          supabase
            .from("user_profiles")
            .update({ focus_stats: stats, updated_at: new Date().toISOString() })
            .eq("id", userId)
            .then(
              ({ error }) => {
                if (error) console.warn("Error syncing focus stats:", error.message);
              },
              (err) => console.warn("Error syncing focus stats:", err)
            );
        }
      }
    }
  }, [pomoState.completedCycles, userId, isDemo]);

  // Auto-link first uncompleted task if activePomoTaskId is null
  useEffect(() => {
    if (!activePomoTaskId && todoTasks.length > 0) {
      const firstUncompleted = todoTasks.find(t => !t.completed);
      if (firstUncompleted) {
        setActivePomoTaskId(firstUncompleted.id);
      } else if (todoTasks[0]) {
        setActivePomoTaskId(todoTasks[0].id);
      }
    }
  }, [todoTasks, activePomoTaskId]);

  // Pomodoro countdown ticker
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (pomoState.isRunning) {
      interval = setInterval(() => {
        setPomoState((prev) => {
          if (prev.timeRemaining <= 1) {
            let nextMode: "focus" | "break" | "long-break";
            let nextCompletedCycles = prev.completedCycles ?? 0;

            // Retrieve user alert sound and notification preferences
            let alertSound: AlertSoundType = "bell";
            let notifEnabled = true;
            try {
              const storedPomo = localStorage.getItem("decdo-pomo-settings");
              if (storedPomo) {
                const parsed = JSON.parse(storedPomo);
                if (parsed.alertSound) alertSound = parsed.alertSound;
                if (typeof parsed.notifEnabled === "boolean") notifEnabled = parsed.notifEnabled;
              }
            } catch (e) {}

            if (prev.mode === "focus") {
              nextCompletedCycles += 1;
              const intervalCount = prev.longBreakInterval ?? 4;
              if (nextCompletedCycles > 0 && nextCompletedCycles % intervalCount === 0) {
                nextMode = "long-break";
              } else {
                nextMode = "break";
              }

              // Play Focus Completion Sound & Notification
              playAlertSound(alertSound, "Nice work, rest now.");
              if (notifEnabled) {
                sendPomodoroNotification("Focus Session Completed! 🍅", "Nice work, rest now.");
              }
            } else {
              nextMode = "focus";

              // Play Break Ended Sound & Notification
              playAlertSound(alertSound, "Let's get to work!");
              if (notifEnabled) {
                sendPomodoroNotification("Break Ended! ⚡", "Let's get to work!");
              }
            }

            let nextDuration = prev.focusDuration;
            if (nextMode === "break") {
              nextDuration = prev.breakDuration;
            } else if (nextMode === "long-break") {
              nextDuration = prev.longBreakDuration ?? 15 * 60;
            }

            const nextIsRunning = nextMode === "focus" ? prev.autoStartFocus : prev.autoStartBreaks;

            return {
              ...prev,
              timeRemaining: nextDuration,
              totalDuration: nextDuration,
              mode: nextMode,
              completedCycles: nextCompletedCycles,
              isRunning: nextIsRunning,
            };
          }
          return {
            ...prev,
            timeRemaining: prev.timeRemaining - 1,
          };
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [pomoState.isRunning]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const typingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startDragOffset = useRef({ x: 0, y: 0 });
  const startPan = useRef({ x: 0, y: 0 });

  // Touch tracking refs
  const touchStartDist = useRef<number | null>(null);
  const touchStartZoom = useRef<number>(1.0);
  const touchStartPan = useRef({ x: 0, y: 0 });
  const touchStartPoint = useRef<{ x: number; y: number } | null>(null);

  // Spacebar panning state & refs
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const spacePressedRef = useRef(false);

  // Scroll session refs
  const scrollSessionTarget = useRef<HTMLElement | null>(null);
  const scrollSessionTimeout = useRef<NodeJS.Timeout | null>(null);

  interface AgentAction {
    type: string;
    widgetType?: WidgetData["type"];
    title?: string;
    text?: string;
    taskId?: string;
    focusMins?: number;
    breakMins?: number;
    animationType?: string;
    url?: string;
    volume?: number;
    playlistIndex?: number;
    gridCol?: number;
    gridRow?: number;
    theme?: string;
    accent?: string;
    bio?: string;
  }

  const executeActions = async (actions: AgentAction[]) => {
    if (!actions || actions.length === 0) return;

    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];

      // Delay for smooth transition
      await new Promise((resolve) => setTimeout(resolve, 800));

      try {
        switch (action.type) {
          case "zoom_in":
            zoomIn();
            break;
          case "zoom_out":
            zoomOut();
            break;
          case "recenter_canvas":
            setPan({ x: 120, y: 100 });
            setZoom(1.0);
            break;
          case "focus_widget":
            {
              const target = String(action.widgetType || "").toLowerCase();
              let widgetId = "";
              if (target.includes("pomo") || target.includes("timer") || target.includes("focus")) {
                widgetId = "pomo-1";
              } else if (target.includes("todo") || target.includes("task") || target.includes("matrix")) {
                widgetId = "todo-1";
              } else if (target.includes("chat") || target.includes("assist") || target.includes("agent") || target.includes("ai")) {
                widgetId = "agent-chat-1";
              } else if (target.includes("media") || target.includes("music") || target.includes("audio") || target.includes("player")) {
                widgetId = "media-1";
              } else {
                const found = widgetsRef.current.find(w => w.type === target || w.id === target);
                if (found) widgetId = found.id;
              }
              if (widgetId) {
                focusWidget(widgetId);
              }
            }
            break;
          case "add_widget":
            setWidgets((prev) => {
              const targetType = action.widgetType || "todo";
              if (prev.some((w) => w.type === targetType)) return prev;
              const newId = targetType === "pomodoro" ? "pomo-1" : "todo-1";

              // Find first empty slot in 2x2 grid
              const occupied = new Set(prev.map(w => `${w.gridCol},${w.gridRow}`));
              let gridCol = 1;
              let gridRow = 1;
              if (!occupied.has("1,1")) { gridCol = 1; gridRow = 1; }
              else if (!occupied.has("2,1")) { gridCol = 2; gridRow = 1; }
              else if (!occupied.has("1,2")) { gridCol = 1; gridRow = 2; }
              else if (!occupied.has("2,2")) { gridCol = 2; gridRow = 2; }

              const widthVal = targetType === "pomodoro" ? 468 : targetType === "todo" ? 624 : 520;
              const heightVal = targetType === "pomodoro" ? 455 : targetType === "todo" ? 680 : 416;

              return [
                ...prev,
                {
                  id: newId,
                  type: targetType,
                  title: action.title || (targetType === "pomodoro" ? "Focus Timer" : "Priority Todo List"),
                  x: 150,
                  y: 100,
                  width: widthVal,
                  height: heightVal,
                  isFocused: false,
                  gridCol,
                  gridRow
                }
              ];
            });

            // Focus it after creation
            setTimeout(() => {
              const widgetId = action.widgetType === "pomodoro" ? "pomo-1" : "todo-1";
              focusWidget(widgetId);
            }, 150);
            break;
          case "remove_widget":
            setWidgets((prev) => prev.filter((w) => w.type !== action.widgetType));
            break;
          case "start_pomodoro":
            {
              let taskId = activePomoTaskId;
              if (!taskId && todoTasks.length > 0) {
                const firstUncompleted = todoTasks.find(t => !t.completed);
                if (firstUncompleted) {
                  taskId = firstUncompleted.id;
                  setActivePomoTaskId(firstUncompleted.id);
                } else if (todoTasks[0]) {
                  taskId = todoTasks[0].id;
                  setActivePomoTaskId(todoTasks[0].id);
                }
              }
              if (taskId) {
                setPomoState((prev) => ({ ...prev, isRunning: true }));
              } else {
                alert("Please create a task first before starting the Focus Timer!");
              }
              focusWidget("pomo-1");
            }
            break;
          case "pause_pomodoro":
            setPomoState((prev) => ({ ...prev, isRunning: false }));
            break;
          case "reset_pomodoro":
            setPomoState((prev) => ({ ...prev, isRunning: false, timeRemaining: prev.totalDuration }));
            break;
          case "add_todo_task":
            {
              const taskText = action.text || "New task";
              const textLower = taskText.toLowerCase();
              const urgent = textLower.includes("asap") || textLower.includes("urgent") || textLower.includes("today") || textLower.includes("now") || textLower.includes("fast");
              const important = textLower.includes("important") || textLower.includes("critical") || textLower.includes("priority") || textLower.includes("key") || textLower.includes("exam") || textLower.includes("work");
              const newTask: TodoTask = {
                id: `task-${Date.now()}`,
                text: taskText,
                completed: false,
                urgent,
                important,
                pinned: false
              };
              setTodoTasks((prev) => [...prev, newTask]);
              focusWidget("todo-1");
            }
            break;
          case "toggle_todo_task":
            setTodoTasks((prev) =>
              prev.map((t) =>
                t.text.toLowerCase().includes((action.text || "").toLowerCase())
                  ? { ...t, completed: !t.completed }
                  : t
              )
            );
            focusWidget("todo-1");
            break;

          case "delete_todo_task":
            {
              const query = (action.text || "").toLowerCase();
              setTodoTasks((prev) => {
                const remaining = prev.filter(t => !t.text.toLowerCase().includes(query));
                const deleted = prev.filter(t => t.text.toLowerCase().includes(query));
                if (deleted.some(d => d.id === activePomoTaskId)) {
                  setActivePomoTaskId(null);
                }
                return remaining;
              });
              focusWidget("todo-1");
            }
            break;
          case "delete_all_todo_tasks":
            setTodoTasks([]);
            setActivePomoTaskId(null);
            focusWidget("todo-1");
            break;
          case "pin_todo_task":
            setTodoTasks((prev) => prev.map(t => t.text.toLowerCase().includes((action.text || "").toLowerCase()) ? { ...t, pinned: true } : t));
            focusWidget("todo-1");
            break;
          case "link_todo_task":
            {
              const queryStr = (action.taskId || "").toLowerCase();
              const task = todoTasks.find(t => t.id === action.taskId || t.text.toLowerCase().includes(queryStr));
              if (task) {
                setActivePomoTaskId(task.id);
              }
              focusWidget("pomo-1");
            }
            break;
          case "update_pomo_durations":
            handleUpdatePomoDurations(
              action.focusMins || 25,
              action.breakMins || 5,
              pomoState.longBreakDuration / 60,
              pomoState.longBreakInterval,
              pomoState.autoStartBreaks,
              pomoState.autoStartFocus
            );
            focusWidget("pomo-1");
            break;
          case "set_pomo_animation":
            {
              const type = action.animationType || "water";
              localStorage.setItem("decdo-pomo-animation", type);
              window.dispatchEvent(new CustomEvent("decdo-pomo-animation-change", { detail: type }));
              focusWidget("pomo-1");
            }
            break;
          case "move_widget":
            {
              const widgetType = action.widgetType;
              const targetCol = action.gridCol || 1;
              const targetRow = action.gridRow || 1;

              setWidgets((prev) => {
                const target = prev.find(w => w.type === widgetType);
                if (!target) return prev;

                const oldCol = target.gridCol;
                const oldRow = target.gridRow;
                const occupant = prev.find(w => w.type !== widgetType && w.gridCol === targetCol && w.gridRow === targetRow);

                const updated = occupant
                  ? prev.map(w => {
                      if (w.type === widgetType) return { ...w, gridCol: targetCol, gridRow: targetRow, isDragging: false };
                      if (w.id === occupant.id) return { ...w, gridCol: oldCol, gridRow: oldRow, isDragging: false };
                      return w;
                    })
                  : prev.map(w => w.type === widgetType ? { ...w, gridCol: targetCol, gridRow: targetRow, isDragging: false } : w);

                const { colX, rowY } = getGridOffsets(updated);
                const next = updated.map(w => ({
                  ...w,
                  x: colX[w.gridCol] ?? w.x,
                  y: rowY[w.gridRow] ?? w.y,
                }));
                widgetsRef.current = next;
                return next;
              });
            }
            break;
          case "play_media":
            window.dispatchEvent(new CustomEvent("decdo-media-control", { detail: "play" }));
            focusWidget("media-1");
            break;
          case "pause_media":
            window.dispatchEvent(new CustomEvent("decdo-media-control", { detail: "pause" }));
            focusWidget("media-1");
            break;
          case "next_media":
            window.dispatchEvent(new CustomEvent("decdo-media-control", { detail: "next" }));
            focusWidget("media-1");
            break;
          case "previous_media":
            window.dispatchEvent(new CustomEvent("decdo-media-control", { detail: "prev" }));
            focusWidget("media-1");
            break;
          case "select_playlist":
            {
              const playlistIdx = action.playlistIndex !== undefined ? Number(action.playlistIndex) : 0;
              window.dispatchEvent(new CustomEvent("decdo-media-playlist", { detail: playlistIdx }));
              focusWidget("media-1");
            }
            break;
          case "set_theme":
            {
              const raw = String(action.theme || "").toLowerCase().trim();
              let targetTheme: ThemeType = "teal";
              if (raw in themes) {
                targetTheme = raw as ThemeType;
              } else if (raw.includes("dark") || raw.includes("night") || raw.includes("black")) {
                targetTheme = "dark";
              } else if (raw.includes("light") || raw.includes("day") || raw.includes("white")) {
                targetTheme = "light";
              } else if (raw.includes("teal") || raw.includes("ocean") || raw.includes("cyan")) {
                targetTheme = "teal";
              } else if (raw.includes("blue") || raw.includes("deep") || raw.includes("navy")) {
                targetTheme = "blue";
              } else if (raw.includes("rose") || raw.includes("lavender") || raw.includes("purple") || raw.includes("nordic") || raw.includes("pink")) {
                targetTheme = "lavender";
              } else if (raw.includes("green") || raw.includes("sage") || raw.includes("emerald")) {
                targetTheme = "green";
              }
              window.dispatchEvent(new CustomEvent("decdo-set-theme", { detail: targetTheme }));
            }
            break;
          case "set_accent":
            {
              const accentColor = action.accent;
              if (accentColor) {
                window.dispatchEvent(new CustomEvent("decdo-set-accent", { detail: accentColor }));
              }
            }
            break;
          case "clear_chat_history":
            handleClearChatHistory();
            break;
          case "ai_prioritize_tasks":
            await handleAutoTagTasks();
            focusWidget("todo-1");
            window.dispatchEvent(new CustomEvent("decdo-set-todo-view", { detail: "matrix" }));
            break;
          case "add_custom_media_link":
            if (action.url) {
              window.dispatchEvent(new CustomEvent("decdo-media-add-link", { detail: action.url }));
              focusWidget("media-1");
            }
            break;
          case "set_media_volume":
            if (typeof action.volume === "number") {
              window.dispatchEvent(new CustomEvent("decdo-media-volume", { detail: action.volume }));
              focusWidget("media-1");
            }
            break;
          case "update_user_bio":
            if (typeof action.bio === "string") {
              const limitedBio = limitBioWords(action.bio);
              if (isDemo) {
                sessionStorage.setItem("decdo-demo-user-bio", limitedBio);
              } else {
                localStorage.setItem("decdo-user-bio", limitedBio);
              }
              window.dispatchEvent(new CustomEvent("decdo-user-bio-updated", { detail: limitedBio }));
              if (userId && !isDemo) {
                supabase
                  .from("user_profiles")
                  .update({ user_bio: limitedBio })
                  .eq("id", userId)
                  .then(
                    ({ error }) => {
                      if (error) console.warn("Error syncing user bio:", error.message);
                    },
                    (err) => console.warn("Error syncing user bio:", err)
                  );
              }
            }
            break;
          default:
            console.warn("Unknown action type:", action.type);
        }
      } catch (err) {
        console.error("Action execution failed:", err);
      }
    }
  };

  // Agent command handler (WhatsApp style, executing canvas changes under the hood)
  const handleAgentCommand = (messageText: string) => {
    const userMsgId = `msg-user-${Date.now()}`;
    const userMsg: Message = {
      id: userMsgId,
      sender: "user",
      text: messageText,
      timestamp: new Date(),
    };

    const aiMsgId = `msg-ai-${Date.now()}`;
    const aiMsg: Message = {
      id: aiMsgId,
      sender: "ai",
      text: "",
      isTyping: true,
      timestamp: new Date(),
    };

    const recentMessages = [...messagesRef.current, userMsg].slice(-15);
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    focusWidget("agent-chat-1", 1.20);

    const demoKey = isDemo ? (sessionStorage.getItem("decdo-demo-gemini-key") || "") : undefined;
    const preferredModel = getPreferredGeminiModel(isDemo, userId);

    void (async () => {
      try {
        let accessToken = "";
        if (!isDemo) {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            accessToken = session?.access_token || "";
          } catch {
            accessToken = "";
          }
        }

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            messages: recentMessages,
            query: messageText,
            clientApiKey: demoKey,
            selectedModel: preferredModel,
            userBio: typeof window !== "undefined"
              ? (isDemo ? sessionStorage.getItem("decdo-demo-user-bio") : localStorage.getItem("decdo-user-bio")) || ""
              : "",
            themeContext: {
              currentTheme: theme,
              currentAccent: accent
            },
            todoTasks: todoTasks,
            pomodoroState: {
              mode: pomoState.mode,
              isRunning: pomoState.isRunning,
              timeRemaining: pomoState.timeRemaining,
              totalDuration: pomoState.totalDuration,
              activeTaskId: activePomoTaskId
            }
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to query Gemini API");
        }

        const aiResponseText = data.reply || "Done!";
        const actions = data.actions || [];
        const modelUsed = data.modelUsed || "gemini-2.5-flash";

        if (typingIntervalRef.current) {
          clearInterval(typingIntervalRef.current);
        }

        let currentText = "";
        const charArray = aiResponseText.split("");
        let charIndex = 0;

        typingIntervalRef.current = setInterval(() => {
          if (charIndex < charArray.length) {
            currentText += charArray[charIndex];
            setMessages((innerPrev) => innerPrev.map(m => m.id === aiMsgId ? { ...m, text: currentText, modelUsed } : m));
            charIndex++;
          } else {
            if (typingIntervalRef.current) {
              clearInterval(typingIntervalRef.current);
              typingIntervalRef.current = null;
            }
            setMessages((innerPrev) => innerPrev.map(m => m.id === aiMsgId ? { ...m, isTyping: false, modelUsed } : m));

            // Run action list sequentially under the hood
            if (actions.length > 0) {
              executeActions(actions);
            }
          }
        }, 20);
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : "An error occurred while connecting to the Gemini AI Brain.";
        console.warn("Chat request error:", errMsg);
        setMessages((innerPrev) => innerPrev.map(m => m.id === aiMsgId ? {
          ...m,
          text: `Error: ${errMsg}`,
          isTyping: false
        } : m));
      }
    })();
  };

  const focusChatWidget = () => {
    // Zoom in even more (1.20 scale, boosted to 1.32) when the user starts typing
    focusWidget("agent-chat-1", 1.20);
  };

  // Expose viewport handlers to parents via ref
  useImperativeHandle(ref, () => ({
    focusWidget,
    resetCanvas,
    zoomIn,
    zoomOut,
    focusChatWidget,
    handleAgentCommand,
  }));

  // Bind Native Listeners to bypass React's passive event defaults
  // This successfully intercepts trackpad pinch-to-zoom and touchscreen pinches to block browser-level page zooms.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Helper to traverse ancestors and find if any are actively scrollable in the wheel's direction
    const findActivelyScrollableParent = (el: HTMLElement | null, deltaY: number, deltaX: number): HTMLElement | null => {
      if (!el || el === canvas) return null;
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      const overflowX = style.overflowX;

      const canScrollY = (overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 2;
      const canScrollX = (overflowX === "auto" || overflowX === "scroll") && el.scrollWidth > el.clientWidth + 2;

      if (canScrollY) {
        const atTop = el.scrollTop <= 1 && deltaY < 0;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && deltaY > 0;
        if (!atTop && !atBottom) {
          return el;
        }
      }

      if (canScrollX) {
        const atLeft = el.scrollLeft <= 1 && (deltaX < 0 || deltaY < 0);
        const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && (deltaX > 0 || deltaY > 0);
        if (!atLeft && !atRight) {
          return el;
        }
      }

      return findActivelyScrollableParent(el.parentElement, deltaY, deltaX);
    };

    // 1. NATIVE WHEEL LISTENER (passive: false)
    const handleNativeWheel = (e: WheelEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      mousePosRef.current = { x: mouseX, y: mouseY, isInside: true };

      // Zooming with wheel: Ctrl/Cmd key (trackpad pinch or Ctrl+wheel) OR Alt key (standard 2D canvas zoom)
      const isZoomGesture = e.ctrlKey || e.metaKey || e.altKey;

      if (isZoomGesture) {
        e.preventDefault();

        // Enable wheel active mode (disables CSS transition lag for instant 60fps response)
        setIsWheelActive(true);
        if (wheelEndTimeout.current) clearTimeout(wheelEndTimeout.current);
        wheelEndTimeout.current = setTimeout(() => {
          setIsWheelActive(false);
        }, 150);

        // Detect discrete mouse wheel step vs continuous trackpad gesture
        const isDiscreteWheel = e.deltaMode !== 0 || Math.abs(e.deltaY) >= 40;

        setZoom((prevZoom) => {
          let zoomFactor: number;
          if (isDiscreteWheel) {
            // Smooth, gentle fixed step per wheel notch (~6.5%)
            zoomFactor = e.deltaY < 0 ? 1.065 : 0.938;
          } else {
            // Continuous progressive damping for trackpad pinch
            zoomFactor = Math.exp(-e.deltaY * 0.0035);
          }
          const nextZoom = Math.min(2.5, Math.max(0.2, prevZoom * zoomFactor));

          setPan((prevPan) => {
            const canvasX = (mouseX - prevPan.x) / prevZoom;
            const canvasY = (mouseY - prevPan.y) / prevZoom;

            return {
              x: mouseX - canvasX * nextZoom,
              y: mouseY - canvasY * nextZoom
            };
          });

          return nextZoom;
        });
        return;
      }

      // Spacebar is held down: pan canvas regardless of where cursor is
      if (spacePressedRef.current) {
        e.preventDefault();
        setIsWheelActive(true);
        if (wheelEndTimeout.current) clearTimeout(wheelEndTimeout.current);
        wheelEndTimeout.current = setTimeout(() => {
          setIsWheelActive(false);
        }, 150);

        setPan((prevPan) => ({
          x: prevPan.x - e.deltaX,
          y: prevPan.y - e.deltaY
        }));
        return;
      }

      // Check if cursor is actively scrolling an internal scrollable widget element (e.g. task list, chat logs)
      const scrollable = findActivelyScrollableParent(e.target as HTMLElement, e.deltaY, e.deltaX);
      if (scrollable) {
        // Natural internal widget scroll — do not preventDefault and let browser scroll the element
        return;
      }

      // Cursor is on canvas background or over non-scrollable widget surfaces: pan canvas smoothly!
      e.preventDefault();
      setIsWheelActive(true);
      if (wheelEndTimeout.current) clearTimeout(wheelEndTimeout.current);
      wheelEndTimeout.current = setTimeout(() => {
        setIsWheelActive(false);
      }, 150);

      // Shift key + scroll wheel = Horizontal Pan
      if (e.shiftKey) {
        const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
        setPan((prevPan) => ({
          x: prevPan.x - delta,
          y: prevPan.y
        }));
        return;
      }

      // Normal scroll wheel = Vertical Pan (and horizontal if trackpad deltaX)
      setPan((prevPan) => ({
        x: prevPan.x - e.deltaX,
        y: prevPan.y - e.deltaY
      }));
    };

    // 2. NATIVE TOUCH LISTENERS (Pinch & Pan)
    const getTouchDistance = (t1: Touch, t2: Touch) => {
      const dx = t1.clientX - t2.clientX;
      const dy = t1.clientY - t2.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const getTouchCenter = (t1: Touch, t2: Touch) => {
      return {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        touchStartDist.current = dist;
        setZoom((prevZoom) => {
          touchStartZoom.current = prevZoom;
          return prevZoom;
        });
        setPan((prevPan) => {
          touchStartPan.current = { ...prevPan };
          return prevPan;
        });
      } else if (e.touches.length === 1) {
        const target = e.target as HTMLElement;
        const scrollable = findActivelyScrollableParent(target, 0, 0);

        // If Spacebar is pressed, force touch to pan the canvas and ignore widget scroll
        if (spacePressedRef.current) {
          e.preventDefault();
          touchStartPoint.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          setPan((prevPan) => {
            touchStartPan.current = { ...prevPan };
            return prevPan;
          });
          touchStartDist.current = null;
          return;
        }

        if (scrollable) {
          // Inside a scrollable element, let the browser scroll. Do NOT call e.preventDefault().
          touchStartPoint.current = null;
        } else {
          e.preventDefault();
          touchStartPoint.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          setPan((prevPan) => {
            touchStartPan.current = { ...prevPan };
            return prevPan;
          });
          touchStartDist.current = null;
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && touchStartDist.current) {
        e.preventDefault();
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const scale = 1 + (dist / touchStartDist.current - 1) * 0.65;
        const nextZoom = Math.min(2.0, Math.max(0.2, touchStartZoom.current * scale));

        const rect = canvas.getBoundingClientRect();
        const center = getTouchCenter(e.touches[0], e.touches[1]);
        const centerX = center.x - rect.left;
        const centerY = center.y - rect.top;

        const canvasX = (centerX - touchStartPan.current.x) / touchStartZoom.current;
        const canvasY = (centerY - touchStartPan.current.y) / touchStartZoom.current;

        setZoom(nextZoom);
        setPan({
          x: centerX - canvasX * nextZoom,
          y: centerY - canvasY * nextZoom,
        });
      } else if (e.touches.length === 1 && touchStartPoint.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - touchStartPoint.current.x;
        const dy = e.touches[0].clientY - touchStartPoint.current.y;
        setPan({
          x: touchStartPan.current.x + dx,
          y: touchStartPan.current.y + dy,
        });
      }
    };

    canvas.addEventListener("wheel", handleNativeWheel, { passive: false });
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });

    // Keyboard spacebar listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const active = document.activeElement;
        const isInput = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.hasAttribute("contenteditable"));
        if (!isInput) {
          e.preventDefault();
          if (!spacePressedRef.current) {
            setIsSpacePressed(true);
            spacePressedRef.current = true;
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsSpacePressed(false);
        spacePressedRef.current = false;
      }
    };

    const handleBlur = () => {
      setIsSpacePressed(false);
      spacePressedRef.current = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      canvas.removeEventListener("wheel", handleNativeWheel);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      if (scrollSessionTimeout.current) {
        clearTimeout(scrollSessionTimeout.current);
      }
    };
  }, []);

  // Auto zoom-to-fit on first mount
  useEffect(() => {
    const timer = setTimeout(() => {
      resetCanvas();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  // Handle Mouse Pan events
  const handleMouseDown = (e: React.MouseEvent) => {
    const isSpace = spacePressedRef.current;
    if (isSpace || e.target === canvasRef.current || (e.target as HTMLElement).classList.contains("canvas-bg")) {
      setIsPanning(true);
      startDragOffset.current = { x: e.clientX, y: e.clientY };
      startPan.current = { ...pan };

      if (isSpace) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      mousePosRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        isInside: true
      };
    }
    if (!isPanning) return;
    const dx = e.clientX - startDragOffset.current.x;
    const dy = e.clientY - startDragOffset.current.y;
    setPan({
      x: startPan.current.x + dx,
      y: startPan.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const zoomIn = () => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const anchorX = mousePosRef.current.isInside && mousePosRef.current.x > 0 ? mousePosRef.current.x : rect.width / 2;
      const anchorY = mousePosRef.current.isInside && mousePosRef.current.y > 0 ? mousePosRef.current.y : rect.height / 2;

      setZoom((prevZoom) => {
        const nextZoom = Math.min(2.5, prevZoom * 1.18);
        setPan((prevPan) => {
          const canvasX = (anchorX - prevPan.x) / prevZoom;
          const canvasY = (anchorY - prevPan.y) / prevZoom;
          return {
            x: anchorX - canvasX * nextZoom,
            y: anchorY - canvasY * nextZoom
          };
        });
        return nextZoom;
      });
    }
  };

  const zoomOut = () => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const anchorX = mousePosRef.current.isInside && mousePosRef.current.x > 0 ? mousePosRef.current.x : rect.width / 2;
      const anchorY = mousePosRef.current.isInside && mousePosRef.current.y > 0 ? mousePosRef.current.y : rect.height / 2;

      setZoom((prevZoom) => {
        const nextZoom = Math.max(0.2, prevZoom / 1.18);
        setPan((prevPan) => {
          const canvasX = (anchorX - prevPan.x) / prevZoom;
          const canvasY = (anchorY - prevPan.y) / prevZoom;
          return {
            x: anchorX - canvasX * nextZoom,
            y: anchorY - canvasY * nextZoom
          };
        });
        return nextZoom;
      });
    }
  };

  const resetCanvas = () => {
    if (!canvasRef.current) return;

    const currentWidgets = widgetsRef.current;
    const { colX, rowY, colWidths, rowHeights } = getGridOffsets(currentWidgets);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    currentWidgets.forEach((w) => {
      const wx = colX[w.gridCol] ?? w.x;
      const wy = rowY[w.gridRow] ?? w.y;
      const ww = colWidths[w.gridCol] ?? w.width;
      const wh = rowHeights[w.gridRow] ?? w.height;
      if (wx < minX) minX = wx;
      if (wx + ww > maxX) maxX = wx + ww;
      if (wy < minY) minY = wy;
      if (wy + wh > maxY) maxY = wy + wh;
    });

    if (minX === Infinity) {
      setZoom(1.0);
      setPan({ x: 120, y: 100 });
      return;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    const viewportW = rect.width || window.innerWidth;
    const viewportH = rect.height || window.innerHeight;

    const padding = 60;
    const contentW = (maxX - minX) + padding * 2;
    const contentH = (maxY - minY) + padding * 2;

    const zoomX = viewportW / contentW;
    const zoomY = viewportH / contentH;

    const fitZoom = Math.min(1.0, Math.max(0.2, Math.min(zoomX, zoomY)));

    const contentCX = minX + (maxX - minX) / 2;
    const contentCY = minY + (maxY - minY) / 2;

    const targetPanX = viewportW / 2 - contentCX * fitZoom;
    const targetPanY = viewportH / 2 - contentCY * fitZoom;

    setZoom(fitZoom);
    setPan({ x: targetPanX, y: targetPanY });
    setWidgets((prev) => prev.map(w => ({ ...w, isFocused: false })));
  };

  const focusWidget = useCallback((id: string, customZoom?: number) => {
    const performFocus = (attemptsLeft: number) => {
      const currentWidgets = widgetsRef.current;
      const target = currentWidgets.find((w) => w.id === id || w.type === id);
      if (!target) {
        if (attemptsLeft > 0) {
          setTimeout(() => performFocus(attemptsLeft - 1), 60);
        }
        return;
      }

      if (!canvasRef.current) return;

      const { colX, rowY, colWidths, rowHeights } = getGridOffsets(currentWidgets);
      const actualX = target.isDragging ? target.x : (colX[target.gridCol] ?? target.x);
      const actualY = target.isDragging ? target.y : (rowY[target.gridRow] ?? target.y);
      const actualW = target.isDragging ? (target.width || 500) : (colWidths[target.gridCol] ?? target.width ?? 500);
      const actualH = target.isDragging ? (target.height || 450) : (rowHeights[target.gridRow] ?? target.height ?? 450);

      // Ensure overflow-hidden canvas container never retains browser-injected scroll offsets
      if (canvasRef.current.scrollTop !== 0) canvasRef.current.scrollTop = 0;
      if (canvasRef.current.scrollLeft !== 0) canvasRef.current.scrollLeft = 0;

      const rect = canvasRef.current.getBoundingClientRect();
      const viewportW = rect.width || window.innerWidth;
      const viewportH = rect.height || window.innerHeight;

      const viewportCenterX = viewportW / 2;
      const viewportCenterY = viewportH / 2;

      const widgetCenterX = actualX + actualW / 2;
      const widgetCenterY = actualY + actualH / 2;
      // Use a stable, static target zoom level to prevent compounding/exponential multiplication on repeated focus.
      // General focus actions use 1.10; custom focus (typing) uses its own static scale (e.g. 1.20).
      const targetZoom = customZoom || 1.10;

      const targetPanX = viewportCenterX - widgetCenterX * targetZoom;
      const targetPanY = viewportCenterY - widgetCenterY * targetZoom;

      setZoom(targetZoom);
      setPan({ x: targetPanX, y: targetPanY });
      setWidgets((prev) => {
        const next = prev.map((w) => w.id === target.id ? { ...w, isFocused: true } : { ...w, isFocused: false });
        widgetsRef.current = next;
        return next;
      });
    };

    performFocus(3);
  }, []);

  const getGridOffsets = (currentWidgets: WidgetData[]) => {
    const colWidths: Record<number, number> = { 1: 572, 2: 520 };
    const rowHeights: Record<number, number> = { 1: 455, 2: 552 };
    const GAP = 30;

    currentWidgets.forEach((w) => {
      const col = w.gridCol;
      const row = w.gridRow;
      colWidths[col] = Math.max(colWidths[col] || 0, w.width);
      rowHeights[row] = Math.max(rowHeights[row] || 0, w.height);
    });

    const colX: Record<number, number> = {
      1: 150,
      2: 150 + colWidths[1] + GAP
    };

    const rowY: Record<number, number> = {
      1: 100,
      2: 100 + rowHeights[1] + GAP
    };

    return { colX, rowY, colWidths, rowHeights };
  };

  const handleDragEnd = (id: string) => {
    setWidgets((prev) => {
      const dragged = prev.find(w => w.id === id);
      if (!dragged) return prev;

      const { colX, rowY, colWidths, rowHeights } = getGridOffsets(prev);
      const cx = dragged.x + dragged.width / 2;
      const cy = dragged.y + dragged.height / 2;

      // Check distance to center of each of the 4 grid slots
      const slots = [
        { col: 1, row: 1, cx: colX[1] + colWidths[1] / 2, cy: rowY[1] + rowHeights[1] / 2 },
        { col: 2, row: 1, cx: colX[2] + colWidths[2] / 2, cy: rowY[1] + rowHeights[1] / 2 },
        { col: 1, row: 2, cx: colX[1] + colWidths[1] / 2, cy: rowY[2] + rowHeights[2] / 2 },
        { col: 2, row: 2, cx: colX[2] + colWidths[2] / 2, cy: rowY[2] + rowHeights[2] / 2 },
      ];

      let bestSlot = slots[0];
      let minDist = Infinity;
      slots.forEach((slot) => {
        const dist = Math.hypot(cx - slot.cx, cy - slot.cy);
        if (dist < minDist) {
          minDist = dist;
          bestSlot = slot;
        }
      });

      const targetCol = bestSlot.col;
      const targetRow = bestSlot.row;
      const oldCol = dragged.gridCol;
      const oldRow = dragged.gridRow;

      const occupant = prev.find(w => w.id !== id && w.gridCol === targetCol && w.gridRow === targetRow);

      const updated = occupant
        ? prev.map((w) => {
            if (w.id === id) {
              return { ...w, gridCol: targetCol, gridRow: targetRow, isDragging: false };
            }
            if (w.id === occupant.id) {
              return { ...w, gridCol: oldCol, gridRow: oldRow, isDragging: false };
            }
            return w;
          })
        : prev.map((w) => {
            if (w.id === id) {
              return { ...w, gridCol: targetCol, gridRow: targetRow, isDragging: false };
            }
            return w;
          });

      const snappedOffsets = getGridOffsets(updated);
      const next = updated.map((w) => ({
        ...w,
        x: snappedOffsets.colX[w.gridCol] ?? w.x,
        y: snappedOffsets.rowY[w.gridRow] ?? w.y,
      }));
      widgetsRef.current = next;
      return next;
    });
  };

  const handleWidgetMove = (id: string, x: number, y: number) => {
    setWidgets((prev) => {
      const next = prev.map(w => w.id === id ? { ...w, x, y, isDragging: true, isFocused: true } : { ...w, isFocused: false });
      widgetsRef.current = next;
      return next;
    });
  };

  const handleWidgetResize = (id: string, width: number, height: number) => {
    setWidgets((prev) => {
      return prev.map(w => w.id === id ? { ...w, width, height } : w);
    });
  };

  const handleDeleteTodoTask = (taskId: string) => {
    setTodoTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (activePomoTaskId === taskId) {
      setActivePomoTaskId(null);
    }
  };

  const handleToggleTodoAttribute = (taskId: string, attribute: "urgent" | "important" | "pinned") => {
    setTodoTasks((prev) => prev.map((t) => {
      if (t.id === taskId) {
        if (attribute === "pinned" && !t.pinned) {
          const pinnedCount = prev.filter(x => x.pinned && !x.completed).length;
          if (pinnedCount >= 3) {
            // Bug #5: Surface a visible notification instead of silently returning
            setPinnedLimitToast("Maximum 3 daily priorities allowed.");
            setTimeout(() => setPinnedLimitToast(""), 3000);
            return t;
          }
        }
        return { ...t, [attribute]: !t[attribute] };
      }
      return t;
    }));
  };

  const handleAutoTagTasks = async () => {
    // In demo mode: block AI tagging and prompt sign-up
    if (isDemo) {
      showDemoToast("✨ AI task tagging requires an account. Sign up to unlock!");
      return;
    }

    const uncompletedTasks = todoTasks.filter(t => !t.completed);
    if (uncompletedTasks.length === 0) return;

    // In demo mode: execute dummy/heuristic Eisenhower classification for preview
    if (isDemo) {
      await new Promise(resolve => setTimeout(resolve, 600));

      const chatText = messages.map(m => m.text).join("\n").toLowerCase();
      setTodoTasks((prev) => prev.map((task, idx) => {
        if (task.completed) return task;

        const text = task.text.toLowerCase();
        let urgent = task.urgent;
        let important = task.important;

        const isMentionedInChat = chatText.includes(text.substring(0, Math.min(10, text.length)));
        const chatHasUrgentKey = chatText.includes("urgent") || chatText.includes("asap") || chatText.includes("today") || chatText.includes("now") || chatText.includes("deadline");

        if (text.includes("asap") || text.includes("urgent") || text.includes("today") || text.includes("now") || (isMentionedInChat && chatHasUrgentKey)) {
          urgent = true;
        } else if (text.includes("later") || text.includes("whenever") || text.includes("maybe")) {
          urgent = false;
        }

        if (text.includes("important") || text.includes("critical") || text.includes("priority") || text.includes("key") || text.includes("exam") || text.includes("work") || isMentionedInChat) {
          important = true;
        }

        // If no keywords matched, assign balanced distribution across quadrants so the demo matrix looks great
        if (!urgent && !important) {
          if (idx % 4 === 0) { urgent = true; important = true; }
          else if (idx % 4 === 1) { urgent = false; important = true; }
          else if (idx % 4 === 2) { urgent = true; important = false; }
          else { urgent = false; important = false; }
        }

        return { ...task, urgent, important };
      }));

      showDemoToast("✨ Demo Mode: Tasks auto-tagged with sample Eisenhower priorities! Sign up for full Gemini AI reasoning.");
      return;
    }

    const userBio = (isDemo
      ? sessionStorage.getItem("decdo-demo-user-bio")
      : localStorage.getItem("decdo-user-bio")) || "";

    try {
      const sessionRes = await supabase.auth.getSession();
      const token = sessionRes.data.session?.access_token;

      const demoKey = isDemo ? (sessionStorage.getItem("decdo-demo-gemini-key") || "") : undefined;
      const preferredModel = getPreferredGeminiModel(isDemo, userId);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode: "categorize_matrix",
          userBio,
          clientApiKey: demoKey,
          selectedModel: preferredModel,
          todoTasks: uncompletedTasks,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.categorizedTasks) && data.categorizedTasks.length > 0) {
          const mapById = new Map<string, { urgent: boolean; important: boolean }>();
          const mapByText = new Map<string, { urgent: boolean; important: boolean }>();

          data.categorizedTasks.forEach((item: { id?: unknown; text?: unknown; urgent?: unknown; important?: unknown }) => {
            if (typeof item.urgent === "boolean" && typeof item.important === "boolean") {
              if (item.id) mapById.set(String(item.id).toLowerCase(), { urgent: item.urgent, important: item.important });
              if (item.text) mapByText.set(String(item.text).toLowerCase().trim(), { urgent: item.urgent, important: item.important });
            }
          });

          setTodoTasks((prev) => prev.map((task) => {
            const taskIdLower = task.id.toLowerCase();
            const taskTextLower = task.text.toLowerCase().trim();

            if (mapById.has(taskIdLower)) {
              const aiCat = mapById.get(taskIdLower)!;
              return { ...task, urgent: aiCat.urgent, important: aiCat.important };
            }
            if (mapByText.has(taskTextLower)) {
              const aiCat = mapByText.get(taskTextLower)!;
              return { ...task, urgent: aiCat.urgent, important: aiCat.important };
            }
            for (const [keyText, aiCat] of mapByText.entries()) {
              if (taskTextLower.includes(keyText) || keyText.includes(taskTextLower)) {
                return { ...task, urgent: aiCat.urgent, important: aiCat.important };
              }
            }
            return task;
          }));
          return;
        }
      }
    } catch (e) {
      console.warn("AI matrix categorization fetch failed, falling back to context heuristics:", e);
    }

    // Heuristic context matching fallback
    const chatText = messages.map(m => m.text).join("\n").toLowerCase();
    setTodoTasks((prev) => prev.map((task) => {
      if (task.completed) return task;

      const text = task.text.toLowerCase();
      let urgent = task.urgent;
      let important = task.important;

      const isMentionedInChat = chatText.includes(text.substring(0, Math.min(10, text.length)));
      const chatHasUrgentKey = chatText.includes("urgent") || chatText.includes("asap") || chatText.includes("today") || chatText.includes("now") || chatText.includes("deadline");

      if (text.includes("asap") || text.includes("urgent") || text.includes("today") || text.includes("now") || (isMentionedInChat && chatHasUrgentKey)) {
        urgent = true;
      } else if (text.includes("later") || text.includes("whenever") || text.includes("maybe")) {
        urgent = false;
      }

      if (text.includes("important") || text.includes("critical") || text.includes("priority") || text.includes("key") || text.includes("exam") || text.includes("work") || isMentionedInChat) {
        important = true;
      }

      return { ...task, urgent, important };
    }));
  };

  const handleUpdatePomoDurations = (
    focusMins: number,
    breakMins: number,
    longBreakMins: number,
    longBreakInterval: number,
    autoStartBreaks: boolean,
    autoStartFocus: boolean
  ) => {
    setPomoState((prev) => {
      const focusDuration = focusMins * 60;
      const breakDuration = breakMins * 60;
      const longBreakDuration = longBreakMins * 60;

      let nextDuration = focusDuration;
      if (prev.mode === "break") {
        nextDuration = breakDuration;
      } else if (prev.mode === "long-break") {
        nextDuration = longBreakDuration;
      }

      return {
        ...prev,
        focusDuration,
        breakDuration,
        longBreakDuration,
        longBreakInterval,
        autoStartBreaks,
        autoStartFocus,
        totalDuration: nextDuration,
        timeRemaining: nextDuration,
        isRunning: false,
      };
    });

    if (!isDemo && userId) {
      setTimeout(() => {
        try {
          const stored = localStorage.getItem("decdo-pomo-settings");
          const settings = stored ? JSON.parse(stored) : {
            focusDuration: focusMins * 60,
            breakDuration: breakMins * 60,
            longBreakDuration: longBreakMins * 60,
            longBreakInterval,
            autoStartBreaks,
            autoStartFocus,
          };
          supabase.from("user_profiles").update({ pomo_settings: settings, updated_at: new Date().toISOString() }).eq("id", userId).then(({ error }) => {
            if (error) console.error("Error syncing pomo settings:", error);
          });
        } catch (e) {}
      }, 50);
    }
  };



  const { colX, rowY, colWidths, rowHeights } = getGridOffsets(widgets);

  return (
    <div
      ref={canvasRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseEnter={() => { mousePosRef.current.isInside = true; }}
      onMouseLeave={() => { mousePosRef.current.isInside = false; handleMouseUp(); }}
      className={`relative w-full h-full overflow-hidden select-none canvas-bg z-10 ${isSpacePressed ? "space-panning" : ""
        } ${isPanning ? "cursor-grabbing is-panning" : "cursor-grab"
        }`}
      style={{ touchAction: "none" }}
    >

      {/* Dynamic Dotted Paper Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none canvas-bg"
        style={{
          backgroundImage: "radial-gradient(var(--border) 1.5px, transparent 1.5px)",
          backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          opacity: 0.7,
        }}
      />

      {/* Viewport scale and translate wrapper */}
      <div
        className="absolute origin-top-left pointer-events-none"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transition: (isPanning || isWheelActive) ? "none" : "transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        {/* Render draggable tiles */}
        {widgets.map((widget) => {
          const tileX = widget.isDragging ? widget.x : colX[widget.gridCol] ?? widget.x;
          const tileY = widget.isDragging ? widget.y : rowY[widget.gridRow] ?? widget.y;
          const tileHeight = widget.isDragging ? widget.height : rowHeights[widget.gridRow] ?? widget.height;
          const tileWidth = widget.isDragging ? widget.width : colWidths[widget.gridCol] ?? widget.width;
          return (
            <CanvasTile
              key={widget.id}
              id={widget.id}
              type={widget.type}
              title={widget.title}
              x={tileX}
              y={tileY}
              width={tileWidth}
              height={tileHeight}
              zoom={zoom}
              isFocused={widget.isFocused}
              isDemo={isDemo}
              onMove={(x, y) => handleWidgetMove(widget.id, x, y)}
              onDragEnd={() => handleDragEnd(widget.id)}
              onResize={(w, h) => handleWidgetResize(widget.id, w, h)}
              chatMessages={messages}
              todoTasks={todoTasks}
              onAddTodoTask={(text) => {
                const textLower = text.toLowerCase();
                const urgent = textLower.includes("asap") || textLower.includes("urgent") || textLower.includes("today") || textLower.includes("now") || textLower.includes("fast");
                const important = textLower.includes("important") || textLower.includes("critical") || textLower.includes("priority") || textLower.includes("key") || textLower.includes("exam") || textLower.includes("work");
                const newTask: TodoTask = {
                  id: `task-${Date.now()}`,
                  text,
                  completed: false,
                  urgent,
                  important,
                  pinned: false
                };
                setTodoTasks((prev) => [...prev, newTask]);
              }}
              onToggleTodoTask={(taskId) => {
                setTodoTasks((prev) => prev.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t));
              }}
              onToggleTodoAttribute={handleToggleTodoAttribute}
              onDeleteTodoTask={handleDeleteTodoTask}
              onDeleteAllTodoTasks={() => {
                setTodoTasks([]);
                setActivePomoTaskId(null);
              }}
              activePomoTaskId={activePomoTaskId}
              onSetActivePomoTaskId={setActivePomoTaskId}
              pomodoroState={pomoState}
              onStartPomodoro={() => {
                if (activePomoTaskId) {
                  setPomoState(prev => ({ ...prev, isRunning: true }));
                } else {
                  const firstUncompleted = todoTasks.find(t => !t.completed);
                  if (firstUncompleted) {
                    setActivePomoTaskId(firstUncompleted.id);
                    setPomoState(prev => ({ ...prev, isRunning: true }));
                  } else if (todoTasks[0]) {
                    setActivePomoTaskId(todoTasks[0].id);
                    setPomoState(prev => ({ ...prev, isRunning: true }));
                  } else {
                    alert("Please create a task first before starting the Focus Timer!");
                  }
                }
              }}
              onPausePomodoro={() => setPomoState(prev => ({ ...prev, isRunning: false }))}
              onResetPomodoro={() => setPomoState(prev => ({ ...prev, timeRemaining: prev.totalDuration, isRunning: false }))}
              onUpdatePomoDurations={handleUpdatePomoDurations}
              onAutoTagTasks={handleAutoTagTasks}
              onClearChatHistory={handleClearChatHistory}
            />
          );
        })}
      </div>

      {/* Floating Canvas Status Indicator (Cleaned up redundant Settings button) */}
      <div className="absolute top-6 left-6 flex items-center gap-2.5 bg-card/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-border shadow-lg text-foreground pointer-events-auto z-40">
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Workspace Active" />
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground">Zoom: <strong className="text-primary font-bold">{Math.round(zoom * 100)}%</strong></span>
          <span className="text-muted-foreground/30">|</span>
          <span className="font-medium text-muted-foreground">Pan: <strong className="text-foreground font-semibold">{Math.round(pan.x)}, {Math.round(pan.y)}</strong></span>
        </div>
      </div>

      {/* Floating Action Box (Simulates AI Focus Hooks) */}
      <div className="absolute top-6 right-6 flex items-center gap-2 bg-card/90 backdrop-blur-md px-3 py-2 rounded-2xl border border-border shadow-lg pointer-events-auto z-40">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-2 pl-1">
          <Sparkles size={12} className="text-primary animate-pulse" />
          <span>AI Focus:</span>
        </div>
        {widgets.map(w => (
          <button
            key={w.id}
            onClick={() => focusWidget(w.id)}
            className={`px-2.5 py-1 text-[11px] rounded-lg border font-semibold cursor-pointer transition-all hover:scale-105 ${w.isFocused
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-foreground/5 border-border text-muted-foreground hover:text-foreground"
              }`}
          >
            {w.title}
          </button>
        ))}
      </div>

      {/* Bottom Right Floating Zoom & Recenter Navigation Bar */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-1.5 bg-card/90 backdrop-blur-md p-1.5 rounded-2xl border border-border shadow-lg pointer-events-auto z-40">
        <button
          onClick={zoomIn}
          className="h-8 w-8 rounded-xl hover:bg-foreground/5 flex items-center justify-center cursor-pointer transition-colors text-muted-foreground hover:text-foreground"
          title="Zoom In"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={zoomOut}
          className="h-8 w-8 rounded-xl hover:bg-foreground/5 flex items-center justify-center cursor-pointer transition-colors text-muted-foreground hover:text-foreground"
          title="Zoom Out"
        >
          <ZoomOut size={16} />
        </button>
        <div className="border-t border-border my-0.5 mx-1" />
        <button
          onClick={resetCanvas}
          className="h-8 w-8 rounded-xl hover:bg-foreground/5 flex items-center justify-center cursor-pointer transition-colors text-muted-foreground hover:text-foreground"
          title="Recenter Canvas"
        >
          <Maximize2 size={14} />
        </button>
      </div>

      {/* Bug #5: Pinned task limit notification toast */}
      {pinnedLimitToast && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold px-4 py-2 rounded-xl shadow-xl backdrop-blur-md pointer-events-none z-50 animate-pulse">
          ⭐ {pinnedLimitToast}
        </div>
      )}

      {/* Demo feature-blocked toast */}
      {demoBlockToast && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-primary/20 border border-primary/40 text-primary text-xs font-bold px-5 py-2.5 rounded-xl shadow-xl backdrop-blur-md pointer-events-none z-50">
          {demoBlockToast}
        </div>
      )}

      {/* Animated Workspace Loading Screen */}
      <WorkspaceLoader isLoading={userId !== null && !isCloudStateLoaded} />

    </div>

  );
});

InfiniteCanvas.displayName = "InfiniteCanvas";
