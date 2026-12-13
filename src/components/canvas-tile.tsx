"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Move,
  Play,
  Pause,
  RotateCcw,
  ListTodo,
  Circle,
  ShieldAlert,
  Bot,
  User,
  Sparkles,
  Check,
  Loader2,
  Plus,
  Clock,
  CheckSquare,
  Flame,
  Star,
  LayoutGrid,
  List,
  Settings,
  ChevronDown,
  Calendar,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Music,
  Trash2,
  Lock,
  Bell
} from "lucide-react";
import {
  playAlertSound,
  sendPomodoroNotification,
  requestBrowserNotificationPermission,
  ALERT_SOUND_OPTIONS,
  AlertSoundType
} from "@/lib/sound-notifications";

interface Track {
  title: string;
  artist: string;
  youtubeId: string;
}

interface Playlist {
  id: string;
  title: string;
  cover?: string;
  tracks: Track[];
}

const getYoutubeThumbnail = (youtubeId: string) => `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;

const PLAYLISTS: Playlist[] = [
  {
    id: "brainwash-lofi",
    title: "Brainwash Lofi (Binaural)",
    tracks: [
      { title: "432Hz Brainwash Lofi Study", artist: "Brainy Audio", youtubeId: "WPni755-Krg" },
      { title: "Alpha Wave Deep Focus", artist: "Binaural Beats", youtubeId: "2OEL4P1rqa0" },
      { title: "Gamma Memory Boost", artist: "Brainwave Sync", youtubeId: "36YnV9STBqc" },
    ]
  },
  {
    id: "brown-noise",
    title: "Brown Noise (Deep Focus)",
    tracks: [
      { title: "Pure Brown Noise 10 Hours", artist: "Deep Noise Shield", youtubeId: "RqzGzwTY-6w" },
      { title: "Airplane Cabin Heavy Rumble", artist: "Sound Shield Pro", youtubeId: "t3W8dK-cMh0" },
      { title: "Sub-Bass Cosmic Hum", artist: "Nebula Audio", youtubeId: "hXn3kS1Vq3M" },
    ]
  },
  {
    id: "rainy-study",
    title: "Rainy Day Study",
    tracks: [
      { title: "Rainy Night Coffee Shop Lofi", artist: "Lofi Cafe", youtubeId: "lTRiuFIWV54" },
      { title: "Cozy Fireside Thunderstorm", artist: "Nature Lofi", youtubeId: "nDq6TstdEi8" },
      { title: "Tokyo Rain Lofi Beats", artist: "Chillhop", youtubeId: "83M68x0iA4k" },
    ]
  },
  {
    id: "synthwave",
    title: "Synthwave Cyber Focus",
    tracks: [
      { title: "Cyber Sunset Coding", artist: "Retro Runner", youtubeId: "4xDzrJKXOOY" },
      { title: "Neon Grid Speedrun", artist: "Synthwave Boy", youtubeId: "2OEL4P1rqa0" },
    ]
  }
];
import { Message, TodoTask, PomodoroState } from "./infinite-canvas";

interface CanvasTileProps {
  id: string;
  type: "pomodoro" | "todo" | "scratchpad" | "agent-chat" | "media";
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: number;
  isFocused: boolean;
  onMove: (x: number, y: number) => void;
  onDragEnd?: () => void;
  onAutoTagTasks?: () => Promise<void>;
  onResize: (width: number, height: number) => void;

  // Lifted Widget States
  chatMessages?: Message[];
  todoTasks?: TodoTask[];
  onAddTodoTask?: (text: string) => void;
  onToggleTodoTask?: (id: string) => void;
  onToggleTodoAttribute?: (id: string, attribute: "urgent" | "important" | "pinned") => void;
  onDeleteTodoTask?: (id: string) => void;
  onDeleteAllTodoTasks?: () => void;
  activePomoTaskId?: string | null;
  onSetActivePomoTaskId?: (id: string | null) => void;
  pomodoroState?: PomodoroState;
  onStartPomodoro?: () => void;
  onPausePomodoro?: () => void;
  onResetPomodoro?: () => void;
  onUpdatePomoDurations?: (
    focusMins: number,
    breakMins: number,
    longBreakMins: number,
    longBreakInterval: number,
    autoStartBreaks: boolean,
    autoStartFocus: boolean
  ) => void;
  onClearChatHistory?: () => void;
  isDemo?: boolean;
}

export function CanvasTile({
  type,
  title,
  x,
  y,
  width,
  height,
  zoom,
  isFocused,
  onMove,
  onDragEnd,
  onAutoTagTasks,
  chatMessages = [],
  todoTasks = [],
  onAddTodoTask,
  onToggleTodoTask,
  onToggleTodoAttribute,
  activePomoTaskId,
  onSetActivePomoTaskId,
  pomodoroState,
  onStartPomodoro,
  onPausePomodoro,
  onResetPomodoro,
  onUpdatePomoDurations,
  onDeleteTodoTask,
  onDeleteAllTodoTasks,
  onClearChatHistory,
  isDemo = false,
}: CanvasTileProps) {
  const currentSize = "medium" as string;

  const [newTodoText, setNewTodoText] = useState("");
  const [isMounted, setIsMounted] = useState(false);

  // Local settings & view states for Pomodoro & Todo List
  const [showPomoSettings, setShowPomoSettings] = useState(false);
  const [focusMins, setFocusMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [longBreakMins, setLongBreakMins] = useState(15);
  const [longBreakInterval, setLongBreakInterval] = useState(4);
  const [autoStartBreaks, setAutoStartBreaks] = useState(false);
  const [autoStartFocus, setAutoStartFocus] = useState(false);
  const [animationType, setAnimationType] = useState<"ring" | "water" | "tree">("water");
  const [alertSound, setAlertSound] = useState<AlertSoundType>("bell");
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const [showTaskDropdown, setShowTaskDropdown] = useState(false);
  const [todoView, setTodoView] = useState<"list" | "matrix">("list");
  const [isClassifying, setIsClassifying] = useState(false);
  const [isDraggingLocal, setIsDraggingLocal] = useState(false);

  // Media Player States (declared before effects that reference their setters)
  const [selectedPlaylistIdx, setSelectedPlaylistIdx] = useState(0);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlayingMedia, setIsPlayingMedia] = useState(false);
  const [, setMediaTime] = useState(0);
  const [mediaVolume, setMediaVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [customInputUrl, setCustomInputUrl] = useState("");
  const [customActiveYtId, setCustomActiveYtId] = useState<string | null>(null);
  const [savedCustomLinks, setSavedCustomLinks] = useState<{ title: string; youtubeId: string }[]>([]);
  const [customUrlError, setCustomUrlError] = useState(""); // Bug #4: tracks invalid URL error message

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const taskDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (type === "agent-chat" && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [type, chatMessages]);

  useEffect(() => {
    if (!showTaskDropdown) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (taskDropdownRef.current && !taskDropdownRef.current.contains(e.target as Node)) {
        setShowTaskDropdown(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowTaskDropdown(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [showTaskDropdown]);

  useEffect(() => {
    if (!pomodoroState) return;
    const syncTimer = setTimeout(() => {
      setFocusMins(Math.round(pomodoroState.focusDuration / 60));
      setBreakMins(Math.round(pomodoroState.breakDuration / 60));
      setLongBreakMins(Math.round((pomodoroState.longBreakDuration ?? 15 * 60) / 60));
      setLongBreakInterval(pomodoroState.longBreakInterval ?? 4);
      setAutoStartBreaks(pomodoroState.autoStartBreaks ?? false);
      setAutoStartFocus(pomodoroState.autoStartFocus ?? false);
    }, 0);
    return () => clearTimeout(syncTimer);
  }, [pomodoroState]);

  useEffect(() => {
    const mountTimer = setTimeout(() => {
      setIsMounted(true);
      const storedAnim = localStorage.getItem("decdo-pomo-animation");
      if (storedAnim === "ring" || storedAnim === "water" || storedAnim === "tree") {
        setAnimationType(storedAnim);
      }

      const storedPomo = localStorage.getItem("decdo-pomo-settings");
      if (storedPomo) {
        try {
          const parsed = JSON.parse(storedPomo);
          if (parsed.alertSound) setAlertSound(parsed.alertSound);
          if (typeof parsed.notifEnabled === "boolean") setNotifEnabled(parsed.notifEnabled);
        } catch {
          // ignore malformed localStorage
        }
      }

      if (typeof window !== "undefined" && "Notification" in window) {
        setNotifPermission(Notification.permission);
      } else {
        setNotifPermission("unsupported");
      }
    }, 0);

    const handleAnimChange = (e: Event) => {
      const typeDetail = (e as CustomEvent).detail;
      if (typeDetail === "ring" || typeDetail === "water" || typeDetail === "tree") {
        setAnimationType(typeDetail);
      }
    };

    const reloadMediaSettings = () => {
      const stored = localStorage.getItem("decdo-media-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (typeof parsed.selectedPlaylistIdx === "number") setSelectedPlaylistIdx(parsed.selectedPlaylistIdx);
          if (typeof parsed.currentTrackIdx === "number") setCurrentTrackIdx(parsed.currentTrackIdx);
          if (typeof parsed.mediaVolume === "number") setMediaVolume(parsed.mediaVolume);
          if (typeof parsed.isMuted === "boolean") setIsMuted(parsed.isMuted);
        } catch { }
      }
    };

    const reloadTodoSettings = () => {
      const stored = localStorage.getItem("decdo-todo-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.todoView === "list" || parsed.todoView === "matrix") {
            setTodoView(parsed.todoView);
          }
        } catch { }
      }
    };

    const handleSetTodoView = (e: Event) => {
      const view = (e as CustomEvent).detail;
      if (view === "list" || view === "matrix") {
        setTodoView(view);
      }
    };

    window.addEventListener("decdo-pomo-animation-change", handleAnimChange);
    window.addEventListener("decdo-media-settings-reloaded", reloadMediaSettings);
    window.addEventListener("decdo-todo-settings-reloaded", reloadTodoSettings);
    window.addEventListener("decdo-set-todo-view", handleSetTodoView);

    return () => {
      clearTimeout(mountTimer);
      window.removeEventListener("decdo-pomo-animation-change", handleAnimChange);
      window.removeEventListener("decdo-media-settings-reloaded", reloadMediaSettings);
      window.removeEventListener("decdo-todo-settings-reloaded", reloadTodoSettings);
      window.removeEventListener("decdo-set-todo-view", handleSetTodoView);
    };
  }, []);


  // Sync saved custom links from localStorage on mount and whenever cloud data reloads
  useEffect(() => {
    if (type !== "media" || !isMounted) return;

    const loadLinks = () => {
      const storedLinks = localStorage.getItem("decdo-custom-media-links");
      if (storedLinks) {
        try {
          const parsed = JSON.parse(storedLinks);
          if (Array.isArray(parsed)) setSavedCustomLinks(parsed);
        } catch { }
      }
    };

    const timer = setTimeout(loadLinks, 0);
    // Re-run when cloud profile data is freshly loaded into localStorage
    window.addEventListener("decdo-media-settings-reloaded", loadLinks);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("decdo-media-settings-reloaded", loadLinks);
    };
  }, [type, isMounted]);

  const handleApplyCustomUrl = (rawUrl: string) => {
    if (!rawUrl || !rawUrl.trim()) return;
    const clean = rawUrl.trim();
    const ytMatch = clean.match(/(?:youtu\.be\/|(?:www\.|music\.)?youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch && ytMatch[1]) {
      const ytId = ytMatch[1];
      setCustomActiveYtId(ytId);
      setIsPlayingMedia(true);

      // Save custom link persistently if not already saved
      if (!savedCustomLinks.some(link => link.youtubeId === ytId)) {
        const newLink = { title: `Custom Stream ${savedCustomLinks.length + 1}`, youtubeId: ytId };
        const updated = [newLink, ...savedCustomLinks];
        setSavedCustomLinks(updated);
        localStorage.setItem("decdo-custom-media-links", JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent("decdo-save-custom-media-links", { detail: updated }));
      }
      setCustomInputUrl("");
      return;
    }
    // Bug #4: Invalid/non-YouTube URL — inform user instead of silently doing nothing
    setCustomUrlError("Please paste a valid YouTube video or music URL.");
    setTimeout(() => setCustomUrlError(""), 3000);
  };


  const handleRemoveSavedLink = (ytId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedCustomLinks.filter(l => l.youtubeId !== ytId);
    setSavedCustomLinks(updated);
    localStorage.setItem("decdo-custom-media-links", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("decdo-save-custom-media-links", { detail: updated }));
    if (customActiveYtId === ytId) {
      setCustomActiveYtId(null);
    }
  };

  // Sync Media Player settings from localStorage on mount
  useEffect(() => {
    if (type !== "media" || !isMounted) return;
    const timer = setTimeout(() => {
      const stored = localStorage.getItem("decdo-media-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (typeof parsed.selectedPlaylistIdx === "number") setSelectedPlaylistIdx(parsed.selectedPlaylistIdx);
          if (typeof parsed.currentTrackIdx === "number") setCurrentTrackIdx(parsed.currentTrackIdx);
          if (typeof parsed.mediaVolume === "number") setMediaVolume(parsed.mediaVolume);
          if (typeof parsed.isMuted === "boolean") setIsMuted(parsed.isMuted);
        } catch { }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [type, isMounted]);

  // Sync Media Player settings back to localStorage and notify parent
  useEffect(() => {
    if (type !== "media" || !isMounted) return;
    localStorage.setItem("decdo-media-settings", JSON.stringify({
      selectedPlaylistIdx,
      currentTrackIdx,
      mediaVolume,
      isMuted
    }));
    window.dispatchEvent(new Event("decdo-media-settings-changed"));
  }, [selectedPlaylistIdx, currentTrackIdx, mediaVolume, isMuted, type, isMounted]);

  // Sync TodoView from localStorage on mount
  useEffect(() => {
    if (type !== "todo" || !isMounted) return;
    const timer = setTimeout(() => {
      const stored = localStorage.getItem("decdo-todo-settings");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.todoView === "list" || parsed.todoView === "matrix") {
            setTodoView(parsed.todoView);
          }
        } catch { }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [type, isMounted]);

  // Sync TodoView back to localStorage and notify parent
  useEffect(() => {
    if (type !== "todo" || !isMounted) return;
    localStorage.setItem("decdo-todo-settings", JSON.stringify({ todoView }));
    window.dispatchEvent(new Event("decdo-todo-settings-changed"));
  }, [todoView, type, isMounted]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleNextTrack = () => {
    const playlist = PLAYLISTS[selectedPlaylistIdx];
    setCurrentTrackIdx((prev) => (prev + 1) % playlist.tracks.length);
    setMediaTime(0);
  };

  const handlePrevTrack = () => {
    const playlist = PLAYLISTS[selectedPlaylistIdx];
    setCurrentTrackIdx((prev) => (prev - 1 + playlist.tracks.length) % playlist.tracks.length);
    setMediaTime(0);
  };

  useEffect(() => {
    if (type !== "media") return;

    const handleMediaControl = (e: Event) => {
      const action = (e as CustomEvent).detail;
      if (action === "play") {
        setIsPlayingMedia(true);
      } else if (action === "pause") {
        setIsPlayingMedia(false);
      } else if (action === "next") {
        const playlist = PLAYLISTS[selectedPlaylistIdx];
        setCurrentTrackIdx((prev) => (prev + 1) % playlist.tracks.length);
        setMediaTime(0);
      } else if (action === "prev") {
        const playlist = PLAYLISTS[selectedPlaylistIdx];
        setCurrentTrackIdx((prev) => (prev - 1 + playlist.tracks.length) % playlist.tracks.length);
        setMediaTime(0);
      }
    };

    const handlePlaylistSelect = (e: Event) => {
      const idx = (e as CustomEvent).detail;
      if (idx >= 0 && idx < PLAYLISTS.length) {
        setSelectedPlaylistIdx(idx);
        setCurrentTrackIdx(0);
        setIsPlayingMedia(true);
      }
    };

    window.addEventListener("decdo-media-control", handleMediaControl);
    window.addEventListener("decdo-media-playlist", handlePlaylistSelect);

    return () => {
      window.removeEventListener("decdo-media-control", handleMediaControl);
      window.removeEventListener("decdo-media-playlist", handlePlaylistSelect);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [type, selectedPlaylistIdx]);

  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const widgetStartPos = useRef({ x: 0, y: 0 });

  // Custom Drag Handlers dividing by zoom for perfect tracking accuracy
  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    isDragging.current = true;
    setIsDraggingLocal(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    widgetStartPos.current = { x, y };

    document.addEventListener("mousemove", handleDragMove);
    document.addEventListener("mouseup", handleDragEnd);
  };

  const handleDragMove = (e: MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    // Divide deltas by zoom scale so widget moves 1:1 with mouse cursor
    onMove(
      widgetStartPos.current.x + dx / zoom,
      widgetStartPos.current.y + dy / zoom
    );
  };

  const handleDragEnd = () => {
    isDragging.current = false;
    setIsDraggingLocal(false);
    document.removeEventListener("mousemove", handleDragMove);
    document.removeEventListener("mouseup", handleDragEnd);
    onDragEnd?.();
  };

  // Adjust widget dimensions based on size presets


  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    onAddTodoTask?.(newTodoText.trim());
    setNewTodoText("");
  };

  // 1. Pomodoro Interactive Widget Renderer
  const renderPomodoroContent = () => {
    const timeRemaining = pomodoroState?.timeRemaining ?? 25 * 60;
    const isRunning = pomodoroState?.isRunning ?? false;
    const totalDuration = pomodoroState?.totalDuration ?? 25 * 60;
    const mode = pomodoroState?.mode ?? "focus";

    const percent = totalDuration > 0 ? (timeRemaining / totalDuration) : 0;
    const progress = totalDuration > 0 ? (1 - timeRemaining / totalDuration) : 0;

    const handlePlayPause = () => {
      if (isRunning) {
        onPausePomodoro?.();
      } else {
        if (!activePomoTaskId) {
          alert("Please select or create a task to link with the Focus Timer before starting!");
          return;
        }
        onStartPomodoro?.();
      }
    };

    const handleReset = () => {
      onResetPomodoro?.();
    };

    const activeTask = todoTasks.find(t => t.id === activePomoTaskId);

    if (currentSize === "small") {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1">
          <span className="text-2xl font-extrabold tracking-tight text-foreground">{formatTime(timeRemaining)}</span>
          <span className="text-[9px] uppercase font-bold text-muted-foreground">{mode}</span>
        </div>
      );
    }

    if (showPomoSettings) {
      return (
        <div className="flex flex-col justify-between h-full py-1.5 px-2 text-foreground">
          <div className="flex justify-between items-center border-b border-border pb-2 mb-2 flex-shrink-0">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Timer Configurations</span>
            <button
              onClick={() => setShowPomoSettings(false)}
              className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
            >
              Back
            </button>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-none pr-1 space-y-3.5 text-xs">
            {/* Durations Group */}
            <div className="space-y-2 bg-foreground/5 p-2.5 rounded-xl border border-border">
              <span className="text-[9px] text-muted-foreground uppercase font-black tracking-wider block">Session Durations (Mins)</span>

              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground text-[11px]">Focus:</span>
                <input
                  type="number" min="1" max="120" value={focusMins}
                  onChange={(e) => setFocusMins(Number(e.target.value))}
                  className="w-14 bg-foreground/10 border border-border px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-foreground"
                />
              </div>

              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground text-[11px]">Short Break:</span>
                <input
                  type="number" min="1" max="60" value={breakMins}
                  onChange={(e) => setBreakMins(Number(e.target.value))}
                  className="w-14 bg-foreground/10 border border-border px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-foreground"
                />
              </div>

              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground text-[11px]">Long Break:</span>
                <input
                  type="number" min="1" max="60" value={longBreakMins}
                  onChange={(e) => setLongBreakMins(Number(e.target.value))}
                  className="w-14 bg-foreground/10 border border-border px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-foreground"
                />
              </div>
            </div>

            {/* Cycles Group */}
            <div className="space-y-2 bg-foreground/5 p-2.5 rounded-xl border border-border">
              <span className="text-[9px] text-muted-foreground uppercase font-black tracking-wider block">Interval Cycles</span>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground text-[11px]">Cycles before Long Break:</span>
                <input
                  type="number" min="1" max="12" value={longBreakInterval}
                  onChange={(e) => setLongBreakInterval(Number(e.target.value))}
                  className="w-14 bg-foreground/10 border border-border px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-foreground"
                />
              </div>
            </div>

            {/* Auto Start Flags */}
            <div className="space-y-2 bg-foreground/5 p-2.5 rounded-xl border border-border">
              <span className="text-[9px] text-muted-foreground uppercase font-black tracking-wider block">Automations</span>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-[11px]">Auto-start Breaks:</span>
                <input
                  type="checkbox" checked={autoStartBreaks}
                  onChange={(e) => setAutoStartBreaks(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 bg-foreground/10 border-border rounded cursor-pointer"
                />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-[11px]">Auto-start Focus:</span>
                <input
                  type="checkbox" checked={autoStartFocus}
                  onChange={(e) => setAutoStartFocus(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 bg-foreground/10 border-border rounded cursor-pointer"
                />
              </div>
            </div>

            {/* Sound Alerts & Desktop Notifications */}
            <div className="space-y-2.5 bg-foreground/5 p-2.5 rounded-xl border border-border">
              <span className="text-[9px] text-muted-foreground uppercase font-black tracking-wider block">Sound & Notifications</span>

              {/* Alert Sound Preset Selection */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground text-[11px] font-semibold">Alert Tone:</span>
                  <button
                    type="button"
                    onClick={() => playAlertSound(alertSound, "Nice work, rest now.")}
                    className="flex items-center gap-1 text-[10px] font-bold text-primary hover:underline cursor-pointer bg-primary/10 px-2 py-0.5 rounded-md transition-colors"
                    title="Play Selected Sound"
                  >
                    <Volume2 size={11} />
                    <span>Test Sound</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALERT_SOUND_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setAlertSound(opt.id);
                        playAlertSound(opt.id, "Nice work, rest now.");
                      }}
                      className={`flex items-center justify-between p-1.5 rounded-lg border text-left cursor-pointer transition-all ${
                        alertSound === opt.id
                          ? "bg-primary/20 border-primary text-primary font-bold shadow-sm"
                          : "bg-foreground/5 border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="text-[10px] truncate">{opt.name}</span>
                      {alertSound === opt.id && <Check size={11} className="text-primary flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Browser Desktop Notifications */}
              <div className="pt-2 border-t border-border/50 space-y-1.5">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <Bell size={12} className="text-primary" />
                    <span className="text-muted-foreground text-[11px] font-semibold">Desktop Notifications:</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifEnabled}
                    onChange={async (e) => {
                      const enabled = e.target.checked;
                      setNotifEnabled(enabled);
                      if (enabled && typeof window !== "undefined" && "Notification" in window && Notification.permission !== "granted") {
                        const perm = await requestBrowserNotificationPermission();
                        setNotifPermission(perm);
                      }
                    }}
                    className="accent-primary h-3.5 w-3.5 bg-foreground/10 border-border rounded cursor-pointer"
                  />
                </div>

                {notifEnabled && (
                  <div className="flex justify-between items-center bg-foreground/5 px-2 py-1.5 rounded-lg border border-border/60">
                    <span className="text-[10px] text-muted-foreground">
                      Status: <strong className={notifPermission === "granted" ? "text-emerald-500" : notifPermission === "denied" ? "text-red-400" : "text-amber-400"}>
                        {notifPermission === "granted" ? "Active" : notifPermission === "denied" ? "Blocked in Browser" : "Permission Needed"}
                      </strong>
                    </span>
                    {notifPermission === "default" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const perm = await requestBrowserNotificationPermission();
                          setNotifPermission(perm);
                        }}
                        className="text-[9px] font-bold bg-primary text-primary-foreground px-2 py-0.5 rounded cursor-pointer hover:bg-primary/90"
                      >
                        Grant
                      </button>
                    )}
                    {notifPermission === "granted" && (
                      <button
                        type="button"
                        onClick={() => {
                          sendPomodoroNotification("Focus Session Completed! 🍅", "Nice work, rest now.");
                          playAlertSound(alertSound, "Nice work, rest now.");
                        }}
                        className="text-[9px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        Send Test
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Animation Selector */}
            <div className="space-y-2 bg-foreground/5 p-2.5 rounded-xl border border-border">
              <span className="text-[9px] text-muted-foreground uppercase font-black tracking-wider block">Progress Visual Style</span>
              <div className="grid grid-cols-3 gap-1 bg-foreground/10 p-0.5 rounded-lg border border-border">
                {(["ring", "water", "tree"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setAnimationType(t);
                      window.dispatchEvent(new CustomEvent("decdo-pomo-animation-change", { detail: t }));
                    }}
                    className={`py-1 text-[9px] font-bold rounded cursor-pointer transition-colors capitalize ${animationType === t
                      ? "bg-primary text-primary-foreground font-black"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    {t === "ring" ? "Ring" : t === "water" ? "Glass" : "Tree"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              onUpdatePomoDurations?.(
                focusMins,
                breakMins,
                longBreakMins,
                longBreakInterval,
                autoStartBreaks,
                autoStartFocus
              );
              // Save preferences to local state and trigger sync
              try {
                const prev = localStorage.getItem("decdo-pomo-settings");
                const parsed = prev ? JSON.parse(prev) : {};
                const updated = {
                  ...parsed,
                  focusDuration: focusMins * 60,
                  breakDuration: breakMins * 60,
                  longBreakDuration: longBreakMins * 60,
                  longBreakInterval,
                  autoStartBreaks,
                  autoStartFocus,
                  alertSound,
                  notifEnabled,
                };
                localStorage.setItem("decdo-pomo-settings", JSON.stringify(updated));
              } catch { }
              window.dispatchEvent(new Event("decdo-pomo-settings-changed"));
              setShowPomoSettings(false);
            }}
            className="w-full py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl cursor-pointer hover:bg-primary/95 transition-colors mt-2 flex-shrink-0"
          >
            Save configurations
          </button>
        </div>
      );
    }

    const renderVisualProgress = () => {
      const isStretched = height > 500;
      const visualSizeClass = isStretched ? "w-44 h-44" : "w-28 h-28";

      if (animationType === "water") {
        const liquidColor = mode === "focus"
          ? "from-amber-500/80 to-amber-400/40"
          : mode === "break"
            ? "from-green-500/80 to-green-400/40"
            : "from-blue-500/80 to-blue-400/40";
        return (
          <div className="relative flex flex-col items-center justify-center h-full">
            <style dangerouslySetInnerHTML={{
              __html: `
              @keyframes wave-move {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .liquid-wave {
                animation: wave-move 6s linear infinite;
              }
            `}} />
            <div className={`relative ${visualSizeClass} border-2 border-border rounded-b-2xl overflow-hidden bg-foreground/5 flex items-end shadow-inner`}>
              <div
                className={`absolute bottom-0 left-0 right-0 w-full bg-gradient-to-t ${liquidColor} transition-all duration-500`}
                style={{ height: `${progress * 100}%` }}
              >
                {progress > 0 && progress < 1 && (
                  <div className="absolute -top-1.5 left-0 w-[200%] h-2.5 overflow-hidden flex liquid-wave">
                    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="w-full h-full fill-current text-inherit opacity-85" style={{ color: mode === "focus" ? "#f59e0b" : mode === "break" ? "#10b981" : "#3b82f6" }}>
                      <path d="M 0 10 Q 25 5 50 10 T 100 10 L 100 20 L 0 20 Z" />
                    </svg>
                    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="w-full h-full fill-current text-inherit opacity-85" style={{ color: mode === "focus" ? "#f59e0b" : mode === "break" ? "#10b981" : "#3b82f6" }}>
                      <path d="M 0 10 Q 25 5 50 10 T 100 10 L 100 20 L 0 20 Z" />
                    </svg>
                  </div>
                )}
                <div className="absolute inset-0 flex justify-around items-center opacity-30 overflow-hidden">
                  <span className="w-0.5 h-0.5 bg-white rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                  <span className="w-1 h-1 bg-white rounded-full animate-ping" style={{ animationDelay: "0.8s" }} />
                  <span className="w-0.5 h-0.5 bg-white rounded-full animate-bounce" style={{ animationDelay: "0.5s" }} />
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-foreground/10 via-transparent to-foreground/5 pointer-events-none rounded-b-2xl" />
              <div className="absolute top-2 left-0 right-0 border-t border-dashed border-border flex justify-between px-1.5 text-[6px] text-muted-foreground">
                <span>GOAL</span>
                <span>100%</span>
              </div>
            </div>
            <span className={`font-black text-muted-foreground mt-1.5 ${isStretched ? "text-[11px]" : "text-[9px]"}`}>{Math.round(progress * 100)}% Hydrated</span>
          </div>
        );
      }

      if (animationType === "tree") {
        let stage = 1;
        if (progress >= 0.95) stage = 5;
        else if (progress >= 0.7) stage = 4;
        else if (progress >= 0.4) stage = 3;
        else if (progress >= 0.15) stage = 2;
        return (
          <div className="relative flex flex-col items-center justify-center">
            <div className={`${visualSizeClass} flex items-center justify-center relative`}>
              {stage === 1 && (
                <svg viewBox="0 0 100 100" className="w-full h-full text-green-500 animate-pulse">
                  <path d="M 15 85 Q 50 82 85 85 L 85 92 L 15 92 Z" fill="#78350f" opacity="0.8" />
                  <path d="M 50 85 Q 48 74 52 68" stroke="#10b981" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <path d="M 52 68 Q 60 62 55 70 Z" fill="#10b981" />
                </svg>
              )}
              {stage === 2 && (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <path d="M 15 85 Q 50 82 85 85 L 85 92 L 15 92 Z" fill="#78350f" opacity="0.8" />
                  <path d="M 50 85 Q 46 68 50 55" stroke="#b45309" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M 50 85 Q 46 68 50 55" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  <path d="M 50 55 Q 60 46 56 59 Z" fill="#10b981" />
                  <path d="M 49 68 Q 38 60 47 64 Z" fill="#059669" />
                </svg>
              )}
              {stage === 3 && (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <path d="M 15 85 Q 50 82 85 85 L 85 92 L 15 92 Z" fill="#78350f" opacity="0.8" />
                  <path d="M 50 85 Q 47 65 50 42" stroke="#78350f" strokeWidth="7" strokeLinecap="round" fill="none" />
                  <path d="M 49 60 Q 36 50 31 52" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <path d="M 50 52 Q 64 44 70 47" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <circle cx="50" cy="35" r="14" fill="#10b981" />
                  <circle cx="34" cy="48" r="9" fill="#059669" />
                  <circle cx="66" cy="44" r="10" fill="#34d399" />
                </svg>
              )}
              {stage === 4 && (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <path d="M 15 85 Q 50 82 85 85 L 85 92 L 15 92 Z" fill="#78350f" opacity="0.8" />
                  <path d="M 50 85 Q 46 60 50 32" stroke="#78350f" strokeWidth="10" strokeLinecap="round" fill="none" />
                  <path d="M 48 56 Q 30 46 25 49" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M 50 48 Q 68 38 75 41" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <circle cx="50" cy="26" r="17" fill="#10b981" />
                  <circle cx="32" cy="40" r="14" fill="#059669" />
                  <circle cx="68" cy="36" r="15" fill="#34d399" />
                  <circle cx="50" cy="40" r="12" fill="#047857" />
                </svg>
              )}
              {stage === 5 && (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <path d="M 15 85 Q 50 82 85 85 L 85 92 L 15 92 Z" fill="#78350f" opacity="0.8" />
                  <path d="M 50 85 Q 46 60 50 32" stroke="#78350f" strokeWidth="10" strokeLinecap="round" fill="none" />
                  <path d="M 48 56 Q 30 46 25 49" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <path d="M 50 48 Q 68 38 75 41" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <circle cx="50" cy="26" r="17" fill="#10b981" />
                  <circle cx="32" cy="40" r="14" fill="#059669" />
                  <circle cx="68" cy="36" r="15" fill="#34d399" />
                  <circle cx="48" cy="20" r="2.5" fill="#f59e0b" />
                  <circle cx="56" cy="28" r="2.5" fill="#f59e0b" />
                  <circle cx="28" cy="38" r="2.5" fill="#f59e0b" />
                  <circle cx="38" cy="42" r="2.5" fill="#ef4444" />
                  <circle cx="64" cy="32" r="2.5" fill="#f59e0b" />
                  <circle cx="72" cy="40" r="2.5" fill="#ef4444" />
                </svg>
              )}
            </div>
            <span className={`font-bold text-muted-foreground mt-1 uppercase tracking-wider ${isStretched ? "text-[11px]" : "text-[9px]"}`}>
              {stage === 1 ? "Sprout" : stage === 2 ? "Sapling" : stage === 3 ? "Young Tree" : stage === 4 ? "Canopy" : "Blooming!"}
            </span>
          </div>
        );
      }

      // Default: Radial Ring
      const ringRadius = isStretched ? 76 : 48;
      const ringCenter = isStretched ? 88 : 56;
      const ringCircum = 2 * Math.PI * ringRadius;

      return (
        <div className="relative flex justify-center items-center">
          <svg className={`${visualSizeClass} transform -rotate-90`}>
            <circle cx={ringCenter} cy={ringCenter} r={ringRadius} className="stroke-foreground/10 fill-transparent" strokeWidth="6" />
            <circle
              cx={ringCenter}
              cy={ringCenter}
              r={ringRadius}
              className={`fill-transparent transition-all duration-300 ${mode === "focus"
                ? "stroke-amber-500"
                : mode === "break"
                  ? "stroke-green-500"
                  : "stroke-blue-500"
                }`}
              strokeWidth="6"
              strokeDasharray={ringCircum}
              strokeDashoffset={ringCircum * (1 - percent)}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center">
            <span className={`font-black text-foreground ${isStretched ? "text-xl" : "text-xs"}`}>{Math.round(percent * 100)}%</span>
            <span className={`uppercase tracking-wider text-muted-foreground mt-0.5 ${isStretched ? "text-[10px]" : "text-[8px]"}`}>{mode}</span>
          </div>
        </div>
      );
    };

    return (
      <div className="flex flex-col justify-between h-full py-1 text-foreground select-none">
        {/* Header section with Settings Gear */}
        <div className="flex justify-between items-center px-1">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
              {mode === "focus" ? "Focus Session" : mode === "break" ? "Break Session" : "Long Break"}
            </span>
            <span className="text-4xl font-black mt-0.5 tracking-tight text-foreground">{formatTime(timeRemaining)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowPomoSettings(true)}
              className="p-1 rounded-lg border border-border hover:border-foreground/20 text-muted-foreground hover:text-foreground cursor-pointer bg-foreground/5 transition-colors"
              title="Timer presets settings"
            >
              <Settings size={12} />
            </button>
            <span className={`text-[9px] uppercase font-black tracking-wider border px-2 py-0.5 rounded-full transition-all ${isRunning
              ? "bg-primary/15 text-primary border-primary/20 animate-pulse"
              : "bg-foreground/5 text-muted-foreground border-border"
              }`}>
              {isRunning ? "Running" : "Paused"}
            </span>
          </div>
        </div>

        {/* Visual Progress Mode rendering (shown in medium and large widget sizes) */}
        <div className="flex-1 flex items-center justify-center my-4 relative min-h-0">
          {renderVisualProgress()}
        </div>

        {/* Task Connection Dropdown (PDF task selector) */}
        <div ref={taskDropdownRef} className="px-1 relative z-20">
          <button
            type="button"
            onClick={() => setShowTaskDropdown(!showTaskDropdown)}
            className="w-full flex items-center justify-between bg-foreground/5 border border-border hover:border-foreground/20 px-2.5 py-1.5 rounded-xl text-[11px] text-foreground cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-1.5 truncate">
              <Clock size={11} className={activeTask ? "text-primary animate-pulse" : "text-muted-foreground"} />
              <span className="truncate">
                {activeTask ? `Active: ${activeTask.text}` : "Link task for pomodoro..."}
              </span>
            </div>
            <ChevronDown size={11} className={`text-muted-foreground transition-transform ${showTaskDropdown ? "rotate-180" : ""}`} />
          </button>

          {showTaskDropdown && (() => {
            const pendingTasks = todoTasks.filter(t => !t.completed);
            return (
              <div
                onWheel={(e) => {
                  if (e.currentTarget.scrollHeight > e.currentTarget.clientHeight) {
                    e.stopPropagation();
                  }
                }}
                className="absolute left-1 right-1 bottom-full mb-1.5 bg-card border border-border rounded-xl shadow-2xl z-30 max-h-56 overflow-y-auto py-1"
              >
                {pendingTasks.length === 0 ? (
                  <div className="text-[10px] text-muted-foreground italic text-center py-2.5 px-2">
                    No pending tasks. Create one!
                  </div>
                ) : (
                  pendingTasks.map(t => {
                    const isSelected = t.id === activePomoTaskId;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => {
                          onSetActivePomoTaskId?.(t.id);
                          setShowTaskDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 text-[11px] cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-primary/15 text-primary font-semibold"
                            : "text-foreground hover:bg-foreground/5"
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5">
                          {t.pinned && <Star size={10} className="text-amber-400 fill-amber-400 flex-shrink-0" />}
                          <span className="truncate">{t.text}</span>
                        </span>
                        {isSelected && <Check size={11} className="text-primary flex-shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            );
          })()}
        </div>

        {/* Controls Start/Stop (PDF: start, stop buttons) */}
        <div className="flex gap-1.5 mt-3 px-1 flex-shrink-0">
          <button
            onClick={handlePlayPause}
            className="flex-1 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer hover:bg-primary/95 transition-colors"
          >
            {isRunning ? <Pause size={12} /> : <Play size={12} />}
            <span>{isRunning ? "Pause" : "Start"}</span>
          </button>
          <button
            onClick={handleReset}
            className="h-8 w-8 rounded-xl border border-border flex items-center justify-center hover:bg-foreground/5 cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>
    );
  };

  // 2. Todo Interactive Widget Renderer
  const renderTodoContent = () => {
    const uncompletedCount = todoTasks.filter(t => !t.completed).length;

    if (currentSize === "small") {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1.5">
          <ListTodo size={24} className="text-primary" />
          <span className="text-[10px] text-muted-foreground font-bold uppercase">{uncompletedCount} Tasks Left</span>
        </div>
      );
    }

    const renderTaskRow = (t: TodoTask) => {
      const isPomoActive = t.id === activePomoTaskId;
      return (
        <div
          key={t.id}
          className={`flex items-center justify-between bg-foreground/5 border border-border hover:border-foreground/20 px-2.5 py-1.5 rounded-xl text-xs transition-all ${t.completed ? "opacity-45" : ""
            }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              onClick={() => onToggleTodoTask?.(t.id)}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex-shrink-0"
            >
              {t.completed ? (
                <CheckSquare size={14} className="text-primary" />
              ) : (
                <Circle size={14} className="text-muted-foreground/40 hover:border-primary/50" />
              )}
            </button>

            <div className="flex flex-col min-w-0 flex-1">
              <span className={`truncate text-foreground font-medium ${t.completed ? "line-through text-muted-foreground" : ""}`}>
                {t.text}
              </span>

              {isPomoActive && (
                <span className="flex items-center gap-1 text-[9px] text-primary font-bold mt-0.5 animate-pulse">
                  <Clock size={9} />
                  <span>Focusing</span>
                </span>
              )}
            </div>
          </div>

          {/* Priority Attribute Toggles */}
          <div className="flex items-center gap-1 ml-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onToggleTodoAttribute?.(t.id, "pinned")}
              className={`p-1 rounded hover:bg-foreground/10 transition-colors cursor-pointer ${t.pinned ? "text-amber-400" : "text-muted-foreground/40 hover:text-foreground"
                }`}
              title={t.pinned ? "Unpin task" : "Pin to Top 3 Priorities"}
            >
              <Star size={11} fill={t.pinned ? "currentColor" : "none"} />
            </button>

            <button
              onClick={() => onToggleTodoAttribute?.(t.id, "important")}
              className={`p-1 rounded hover:bg-foreground/10 transition-colors cursor-pointer ${t.important ? "text-orange-400" : "text-muted-foreground/40 hover:text-foreground"
                }`}
              title="Toggle Important"
            >
              <ShieldAlert size={11} />
            </button>

            <button
              onClick={() => onToggleTodoAttribute?.(t.id, "urgent")}
              className={`p-1 rounded hover:bg-foreground/10 transition-colors cursor-pointer ${t.urgent ? "text-red-400" : "text-muted-foreground/40 hover:text-foreground"
                }`}
              title="Toggle Urgent"
            >
              <Flame size={11} />
            </button>

            <button
              onClick={() => onDeleteTodoTask?.(t.id)}
              className="p-1 rounded hover:bg-red-500/10 text-muted-foreground/40 hover:text-red-400 transition-colors cursor-pointer"
              title="Delete Task"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>
      );
    };

    const renderMatrixItem = (t: TodoTask) => {
      const isPomoActive = t.id === activePomoTaskId;
      return (
        <div
          key={t.id}
          onClick={() => onToggleTodoTask?.(t.id)}
          className="flex items-center justify-between bg-foreground/5 hover:bg-foreground/10 px-2 py-1.5 rounded-lg cursor-pointer transition-all border border-transparent hover:border-border text-[10px] group"
        >
          <span className="truncate text-foreground font-medium flex-1 pr-1">
            {t.text}
          </span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {isPomoActive && (
              <Clock size={8} className="text-primary animate-pulse" />
            )}
            <span title="AI Categorized Priority">
              <Sparkles size={8} className="text-primary/60 group-hover:text-primary transition-colors" />
            </span>
          </div>
        </div>
      );
    };

    // Filter Eisenhower Quadrants (Matrix View)
    const quad1 = todoTasks.filter(t => t.urgent && t.important && !t.completed);
    const quad2 = todoTasks.filter(t => t.urgent && !t.important && !t.completed);
    const quad3 = todoTasks.filter(t => !t.urgent && t.important && !t.completed);
    const quad4 = todoTasks.filter(t => !t.urgent && !t.important && !t.completed);

    // List View categorization (Top 3 priority reservation)
    const pinnedTasks = todoTasks.filter(t => t.pinned && !t.completed).slice(0, 3);
    const otherTasks = todoTasks
      .filter(t => !pinnedTasks.some(p => p.id === t.id))
      .sort((a, b) => {
        if (a.completed && !b.completed) return 1;
        if (!a.completed && b.completed) return -1;
        return 0;
      });

    return (
      <div className="flex flex-col h-full py-1 text-foreground gap-2 min-h-0">
        {/* Toggle Pill Segment Selector */}
        <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground uppercase border-b border-border pb-2 flex-shrink-0">
          <div className="flex items-center gap-1 bg-foreground/5 p-0.5 rounded-lg border border-border">
            <button
              onClick={() => setTodoView("list")}
              className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all ${todoView === "list" ? "bg-primary text-primary-foreground font-black" : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <List size={10} />
              <span>List</span>
            </button>
            <button
              onClick={() => setTodoView("matrix")}
              className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all ${todoView === "matrix" ? "bg-primary text-primary-foreground font-black" : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <LayoutGrid size={10} />
              <span>Matrix</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {/* AI Tag Button - ALWAYS visible in both demo and registered modes */}
            <button
              onClick={async () => {
                if (todoTasks.length === 0 || isClassifying) return;
                setIsClassifying(true);
                await onAutoTagTasks?.();
                setIsClassifying(false);
                setTodoView("matrix");
              }}
              disabled={todoTasks.length === 0 || isClassifying}
              className={`px-2 py-0.5 rounded border transition-all text-[9px] uppercase tracking-wider flex items-center gap-1 font-extrabold select-none ${
                todoTasks.length === 0
                  ? "border-border/40 bg-foreground/5 text-muted-foreground/40 cursor-not-allowed opacity-50"
                  : isDemo
                  ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer active:scale-95 shadow-sm"
                  : "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer active:scale-95 shadow-sm"
              }`}
              title={
                todoTasks.length === 0
                  ? "Add tasks first to categorize with AI"
                  : isDemo
                  ? "AI Task Categorization (Demo Preview)"
                  : "Re-run AI Task Categorization using your Personal Bio context"
              }
            >
              <Sparkles size={10} className={todoTasks.length > 0 && !isClassifying ? "animate-pulse" : ""} />
              <span>AI Tag</span>
            </button>
            <span className="text-primary font-bold">Total: {todoTasks.length} Tasks</span>
            {todoTasks.length > 0 && (
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to delete all tasks?")) {
                    onDeleteAllTodoTasks?.();
                  }
                }}
                className="px-2 py-0.5 rounded border border-red-500/30 bg-red-500/10 text-red-400 font-extrabold hover:bg-red-500/20 transition-all cursor-pointer text-[8px] uppercase tracking-wider"
                title="Delete All Tasks"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* View Switch rendering */}
        <div className="flex-1 min-h-0 overflow-hidden relative">
          {isClassifying && (
            <div className="absolute inset-0 bg-card/95 flex flex-col items-center justify-center gap-2.5 z-30 animate-fade-in">
              <div className="relative flex items-center justify-center">
                <Loader2 size={32} className="text-primary animate-spin" />
                <Sparkles size={14} className="text-primary absolute animate-pulse" />
              </div>
              <div className="flex flex-col items-center gap-0.5 px-4 text-center">
                <span className="text-[10px] font-black text-foreground uppercase tracking-widest animate-pulse">AI Agent Reasoning</span>
                <span className="text-[9px] text-muted-foreground max-w-[200px]">Classifying tasks into Eisenhower quadrants based on context...</span>
              </div>
            </div>
          )}
          {todoView === "list" ? (
            <div className="h-full overflow-y-auto scrollbar-none flex flex-col gap-3 pr-1 py-1">
              {/* Top 3 Priorities Section */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 pl-1 mb-0.5 text-[10px] font-black text-amber-400 uppercase tracking-widest">
                  <Star size={10} fill="currentColor" />
                  <span>Top 3 Daily Priorities</span>
                </div>
                {pinnedTasks.length === 0 ? (
                  <div className="text-[10px] text-muted-foreground italic border border-dashed border-border bg-foreground/5 p-3 rounded-xl text-center">
                    Star a task to pin it as a daily priority.
                  </div>
                ) : (
                  pinnedTasks.map(renderTaskRow)
                )}
              </div>

              {/* Other Tasks Section */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1 pl-1 mb-0.5 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  <ListTodo size={10} />
                  <span>All Other Tasks</span>
                </div>
                {otherTasks.length === 0 ? (
                  <div className="text-[10px] text-muted-foreground italic text-center py-4">No other tasks.</div>
                ) : (
                  otherTasks.map(renderTaskRow)
                )}
              </div>
            </div>
          ) : (
            // Eisenhower 2x2 Matrix View
            <div className="grid grid-cols-2 grid-rows-2 gap-2 h-full min-h-0 text-[10px]">
              {/* Q1: Do First (Urgent & Important) - glowing gold border */}
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-2 flex flex-col min-h-0 ring-1 ring-primary/20 shadow-[0_0_10px_rgba(var(--primary-rgb),0.1)] theme-transition">
                <div className="flex items-center justify-between border-b border-primary/10 pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-primary uppercase tracking-wider flex items-center gap-1">
                    <Flame size={10} className="text-primary animate-pulse" />
                    <span>Do First</span>
                  </span>
                  <span className="text-[8px] text-primary/70">Urgent + Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad1.length === 0 ? (
                    <span className="text-[9px] text-muted-foreground italic block text-center py-2">Empty</span>
                  ) : (
                    quad1.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q2: Delegate (Urgent & Not Important) */}
              <div className="bg-foreground/5 border border-border rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-border pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-red-400 uppercase tracking-wider flex items-center gap-1">
                    <Clock size={10} />
                    <span>Delegate</span>
                  </span>
                  <span className="text-[8px] text-muted-foreground">Urgent + Non-Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad2.length === 0 ? (
                    <span className="text-[9px] text-muted-foreground italic block text-center py-2">Empty</span>
                  ) : (
                    quad2.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q3: Schedule (Important & Not Urgent) */}
              <div className="bg-foreground/5 border border-border rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-border pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-orange-400 uppercase tracking-wider flex items-center gap-1">
                    <Calendar size={10} />
                    <span>Schedule</span>
                  </span>
                  <span className="text-[8px] text-muted-foreground">Non-Urgent + Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad3.length === 0 ? (
                    <span className="text-[9px] text-muted-foreground italic block text-center py-2">Empty</span>
                  ) : (
                    quad3.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q4: Eliminate (Not Urgent & Not Important) */}
              <div className="bg-foreground/5 border border-border rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-border pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Circle size={10} />
                    <span>Eliminate</span>
                  </span>
                  <span className="text-[8px] text-muted-foreground">Non-Urgent/Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad4.length === 0 ? (
                    <span className="text-[9px] text-muted-foreground italic block text-center py-2">Empty</span>
                  ) : (
                    quad4.map(renderMatrixItem)
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input creation form */}
        <form onSubmit={handleAddTodo} className="flex gap-1.5 mt-auto pt-2 border-t border-border flex-shrink-0">
          <input
            type="text"
            placeholder="Add new task..."
            value={newTodoText}
            onChange={(e) => setNewTodoText(e.target.value)}
            className="flex-1 bg-foreground/5 border border-border px-2.5 py-1.5 rounded-lg text-xs outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground/40"
          />
          <button type="submit" className="px-2 py-1 rounded-lg bg-primary text-primary-foreground flex items-center justify-center cursor-pointer hover:bg-primary/95 transition-colors">
            <Plus size={14} />
          </button>
        </form>
      </div>
    );
  };

  // 3. AI Agent Chat Widget Renderer (WhatsApp-like layout)
  const renderAgentChatContent = () => {
    if (currentSize === "small") {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1.5 text-foreground">
          <Bot size={24} className="text-primary animate-pulse" />
          <span className="text-[10px] text-muted-foreground font-bold uppercase">{chatMessages.length} Messages</span>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full text-foreground min-h-0">
        {/* Chat history log takes full space */}
        <div className="flex-1 flex flex-col min-h-0 bg-foreground/5 border border-border rounded-xl p-3">
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto scrollbar-none space-y-3.5 pr-1 py-1">
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                {msg.sender === "ai" && (
                  <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0 theme-transition">
                    <Bot size={13} />
                  </div>
                )}
                <div className="flex flex-col max-w-[80%]">
                  <div className={`text-xs px-3.5 py-2.5 rounded-2xl leading-relaxed ${msg.sender === "user"
                    ? "bg-primary text-primary-foreground font-semibold rounded-tr-none shadow-md shadow-primary/5 theme-transition"
                    : "bg-foreground/5 border border-border text-foreground rounded-tl-none"
                    }`}>
                    {msg.text || (msg.isTyping && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Loader2 size={11} className="animate-spin" />
                        <span>Thinking...</span>
                      </div>
                    ))}
                  </div>
                  {/* Timestamp & Model Badge */}
                  <div className={`flex items-center gap-1.5 mt-1 px-1 text-[8px] text-muted-foreground/60 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                    <span>
                      {isMounted
                        ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                        : ""}
                    </span>
                    {msg.sender === "ai" && (
                      <>
                        <span>•</span>
                        <span className="font-semibold text-primary/80 bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-md">
                          {msg.modelUsed || "gemini-2.5-flash"}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {msg.sender === "user" && (
                  <div className="h-7 w-7 rounded-lg bg-foreground/5 border border-border flex items-center justify-center text-muted-foreground flex-shrink-0">
                    <User size={13} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // 4. Ambient Media Player Widget Renderer
  const renderMediaContent = () => {
    const playlist = PLAYLISTS[selectedPlaylistIdx];
    const track = playlist.tracks[currentTrackIdx];
    const isStretchedMedia = height > 500;

    const activeYtId = customActiveYtId || track.youtubeId;
    const activeCustomObj = savedCustomLinks.find(l => l.youtubeId === customActiveYtId);
    const coverArtUrl = getYoutubeThumbnail(activeYtId);

    const displayTitle = customActiveYtId ? (activeCustomObj?.title || "Personal Track") : track.title;
    const displayArtist = customActiveYtId ? "My Account • Personalized Audio" : `${track.artist} • ${playlist.title}`;

    if (currentSize === "small") {
      return (
        <div className="flex flex-col h-full justify-between p-1 text-foreground gap-2 select-none relative overflow-hidden">
          <div className="flex items-center gap-3 relative z-10">
            <img
              src={coverArtUrl}
              alt={displayTitle}
              className="w-14 h-14 rounded-lg object-cover shadow-md border border-border"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate text-primary">{displayTitle}</div>
              <div className="text-[10px] text-muted-foreground truncate font-semibold">{displayArtist}</div>
            </div>
          </div>

          <div className="flex items-center justify-between bg-foreground/5 px-2.5 py-1.5 rounded-lg border border-border relative z-10">
            <button
              onClick={() => {
                setCustomActiveYtId(null);
                handlePrevTrack();
              }}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <SkipBack size={14} />
            </button>
            <button
              onClick={() => setIsPlayingMedia(!isPlayingMedia)}
              className="w-7 h-7 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:scale-105 transition-all cursor-pointer"
            >
              {isPlayingMedia ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" className="ml-0.5" />}
            </button>
            <button
              onClick={() => {
                setCustomActiveYtId(null);
                handleNextTrack();
              }}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <SkipForward size={14} />
            </button>
          </div>

          {/* Hidden YouTube audio player iframe */}
          <div className="w-0 h-0 opacity-0 overflow-hidden pointer-events-none absolute left-[-9999px]">
            {isPlayingMedia && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeYtId}?autoplay=1&enablejsapi=1`}
                title="Audio Stream"
                allow="autoplay"
              />
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full text-foreground min-h-0 select-none gap-2">
        {/* Personalized Custom Link Input Bar */}
        {isDemo ? (
          // In demo mode: custom track adding is locked
          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent("decdo-open-auth", { detail: { mode: "register" } }));
            }}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 px-3 py-1.5 rounded-lg flex-shrink-0 cursor-pointer transition-colors text-left"
            title="Custom tracks require an account — Click to sign up"
          >
            <Music size={12} className="text-white/40 shrink-0" />
            <span className="text-[11px] text-white/50 font-semibold flex-1">Custom tracks require an account</span>
            <span className="text-[9px] font-black text-amber-300 uppercase tracking-wider border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 rounded-md flex items-center gap-1">
              <Lock size={9} /> Need Sign Up
            </span>
          </button>
        ) : (
        <div className="flex items-center gap-1.5 bg-foreground/10 border border-border px-2 py-1 rounded-lg flex-shrink-0">
          <input
            type="text"
            placeholder="Paste YouTube audio or playlist link..."
            value={customInputUrl}
            onChange={(e) => setCustomInputUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleApplyCustomUrl(customInputUrl);
            }}
            className="bg-transparent text-[11px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none flex-1 font-mono"
          />
          <button
            onClick={() => handleApplyCustomUrl(customInputUrl)}
            className="text-[10px] font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 px-2 py-0.5 rounded transition-colors cursor-pointer flex-shrink-0"
          >
            + Add Track
          </button>
          {customActiveYtId && (
            <>
              <button
                onClick={(e) => handleRemoveSavedLink(customActiveYtId, e)}
                className="text-[10px] font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2 py-0.5 rounded transition-colors cursor-pointer flex-shrink-0 flex items-center gap-1"
                title="Remove this track from my account"
              >
                <Trash2 size={10} />
                Remove Track
              </button>
              <button
                onClick={() => setCustomActiveYtId(null)}
                className="text-[10px] font-bold text-muted-foreground bg-foreground/10 hover:bg-foreground/20 border border-border px-1.5 py-0.5 rounded transition-colors cursor-pointer flex-shrink-0"
              >
                Reset
              </button>
            </>
          )}
        </div>
        )}

        {/* Bug #4: Error feedback for invalid URL input */}
        {customUrlError && (
          <div className="text-[10px] text-red-400 font-bold px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-lg flex-shrink-0 animate-pulse">
            {customUrlError}
          </div>
        )}


        <div className="flex-1 min-h-0 px-4 py-2.5 rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden bg-black/50 shadow-inner">
          {/* Lowered Blur Background Ambient Live YouTube Thumbnail */}
          <img
            src={coverArtUrl}
            alt=""
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${activeYtId}/0.jpg`;
            }}
            className="absolute inset-0 w-full h-full object-cover filter blur-sm opacity-15 scale-105 pointer-events-none transition-all duration-700"
          />

          {/* Unified Centered Layout Block */}
          <div className="flex items-center justify-center gap-5 z-10 max-w-full px-2">
            {/* Front Live Thumbnail Image */}
            <div className="relative flex-shrink-0">
              <img
                src={coverArtUrl}
                alt={displayTitle}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${activeYtId}/0.jpg`;
                }}
                className={`${isStretchedMedia ? "w-24 h-24" : "w-22 h-22"} rounded-2xl object-cover shadow-2xl border border-border transition-transform duration-500 hover:scale-105`}
              />
              {isPlayingMedia && (
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/70 to-transparent pointer-events-none flex items-end justify-center pb-2">
                  <Music size={14} className="text-primary animate-bounce" />
                </div>
              )}
            </div>

            {/* Vertical Gradient Separator Line */}
            <div className="w-[1px] h-20 bg-gradient-to-b from-transparent via-border to-transparent flex-shrink-0 shadow-sm" />

            {/* Right Track Info & Scaled Centered Playback Controls */}
            <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center py-0.5">
              <div className="min-w-0 w-full px-1">
                <div className={`${isStretchedMedia ? "text-base" : "text-sm"} font-black tracking-tight truncate text-primary drop-shadow`}>
                  {displayTitle}
                </div>
                <div className={`${isStretchedMedia ? "text-xs" : "text-[11px]"} text-muted-foreground truncate font-semibold mt-0.5`}>
                  {displayArtist}
                </div>
              </div>

              {/* Scaled Playback Controls Centered + Volume Slider */}
              <div className="flex items-center justify-center gap-3 mt-2.5">
                <button
                  onClick={() => {
                    setCustomActiveYtId(null);
                    handlePrevTrack();
                  }}
                  className="w-9 h-9 rounded-full bg-foreground/10 hover:bg-foreground/20 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all cursor-pointer hover:scale-105 active:scale-95"
                  title="Previous Track"
                >
                  <SkipBack size={15} />
                </button>

                <button
                  onClick={() => setIsPlayingMedia(!isPlayingMedia)}
                  className="w-11 h-11 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:scale-110 transition-all shadow-xl cursor-pointer active:scale-95"
                  title={isPlayingMedia ? "Pause Audio" : "Play Audio"}
                >
                  {isPlayingMedia ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                </button>

                <button
                  onClick={() => {
                    setCustomActiveYtId(null);
                    handleNextTrack();
                  }}
                  className="w-9 h-9 rounded-full bg-foreground/10 hover:bg-foreground/20 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all cursor-pointer hover:scale-105 active:scale-95"
                  title="Next Track"
                >
                  <SkipForward size={15} />
                </button>

                {/* Scaled Volume Control */}
                <div className="flex items-center gap-1.5 pl-3 border-l border-border ml-1">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || mediaVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : mediaVolume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMediaVolume(val);
                      setIsMuted(false);
                    }}
                    className="w-16 h-1.5 bg-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
                    title={`Volume: ${Math.round((isMuted ? 0 : mediaVolume) * 100)}%`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hidden YouTube audio player iframe */}
        <div className="w-0 h-0 opacity-0 overflow-hidden pointer-events-none absolute left-[-9999px]">
          {isPlayingMedia && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${activeYtId}?autoplay=1&enablejsapi=1`}
              title="Audio Stream"
              allow="autoplay"
            />
          )}
        </div>

        {/* Expanded Station selector bar (Demo Tracks + My Personalized Tracks) */}
        <div
          onWheel={(e) => {
            if (e.deltaY !== 0 && !e.ctrlKey && !e.metaKey) {
              e.currentTarget.scrollLeft += e.deltaY;
            }
          }}
          className="h-24 flex-shrink-0 flex gap-2.5 overflow-x-auto scrollbar-none items-center pt-1"
        >
          {/* Demo Tracks Available for Every User */}
          {PLAYLISTS.map((pl, idx) => {
            const isActive = !customActiveYtId && selectedPlaylistIdx === idx;
            const stationThumb = getYoutubeThumbnail(pl.tracks[0].youtubeId);
            return (
              <button
                key={pl.id}
                onClick={() => {
                  setCustomActiveYtId(null);
                  setSelectedPlaylistIdx(idx);
                  setCurrentTrackIdx(0);
                  setIsPlayingMedia(true);
                }}
                className={`flex-shrink-0 w-28 h-full rounded-xl border flex flex-col items-center justify-between p-1.5 text-center cursor-pointer transition-all hover:bg-foreground/10 relative overflow-hidden bg-foreground/5 ${isActive ? "border-primary bg-primary/20 ring-1 ring-primary/40" : "border-border"}`}
              >
                <img src={stationThumb} alt={pl.title} className="w-full h-13 rounded-lg object-cover border border-border opacity-90 shadow-sm" />
                <span className={`text-[10px] truncate w-full px-1 ${isActive ? "text-primary font-black" : "text-foreground font-bold"}`}>{pl.title}</span>
              </button>
            );
          })}

          {/* User's Account-Specific Personalized Saved Tracks */}
          {savedCustomLinks.map((savedLink) => {
            const isActive = customActiveYtId === savedLink.youtubeId;
            const linkThumb = getYoutubeThumbnail(savedLink.youtubeId);
            return (
              <div
                key={savedLink.youtubeId}
                onClick={() => {
                  setCustomActiveYtId(savedLink.youtubeId);
                  setIsPlayingMedia(true);
                }}
                className={`flex-shrink-0 w-28 h-full rounded-xl border flex flex-col items-center justify-between p-1.5 text-center cursor-pointer transition-all hover:bg-foreground/10 relative overflow-hidden bg-foreground/5 ${isActive ? "border-primary bg-primary/20 ring-1 ring-primary/40" : "border-border"}`}
              >
                <div className="relative w-full h-13 rounded-lg overflow-hidden border border-border">
                  <img src={linkThumb} alt={savedLink.title} className="w-full h-full object-cover opacity-90" />
                  <span className="absolute top-0.5 left-0.5 bg-primary/90 text-primary-foreground text-[8px] font-black px-1 rounded shadow-sm">My Track</span>
                  <button
                    onClick={(e) => handleRemoveSavedLink(savedLink.youtubeId, e)}
                    className="absolute top-0.5 right-0.5 bg-black/80 hover:bg-red-500/90 text-white p-0.5 rounded transition-colors"
                    title="Remove My Track"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
                <span className={`text-[10px] truncate w-full px-1 ${isActive ? "text-primary font-black" : "text-foreground font-bold"}`}>{savedLink.title}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`absolute pointer-events-auto bg-card rounded-2xl border flex flex-col shadow-2xl transition-all theme-transition canvas-tile ${isFocused
        ? "border-primary shadow-primary/10 ring-2 ring-primary/25"
        : "border-border hover:border-foreground/20"
        }`}
      style={{
        left: x,
        top: y,
        width,
        height,
        zIndex: isFocused ? 20 : 10,
        transition: isDraggingLocal
          ? "none"
          : "left 0.3s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.3s cubic-bezier(0.2, 0.8, 0.2, 1), width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1), height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
      }}
    >
      {/* Title Bar acting as Drag Handle */}
      <div
        onMouseDown={handleDragStart}
        className="flex items-center justify-between p-3.5 border-b border-border cursor-grab active:cursor-grabbing select-none hover:bg-foreground/5 rounded-t-2xl flex-shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Move size={12} className="text-primary theme-transition" />
          <span className="text-[10px] font-extrabold text-foreground truncate uppercase tracking-widest">{title}</span>
        </div>

        {type === "agent-chat" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onClearChatHistory) onClearChatHistory();
              else window.dispatchEvent(new Event("decdo-clear-chat-history"));
            }}
            className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground hover:text-red-400 bg-foreground/5 hover:bg-red-500/10 border border-border hover:border-red-500/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            title="Clear Chat History"
          >
            <Trash2 size={11} />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Widget Body Container */}
      <div className="flex-1 p-4 overflow-hidden min-h-0">
        {type === "pomodoro" && renderPomodoroContent()}
        {type === "todo" && renderTodoContent()}
        {type === "agent-chat" && renderAgentChatContent()}
        {type === "media" && renderMediaContent()}
      </div>
    </div>
  );
}
