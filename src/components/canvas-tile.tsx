"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Maximize2, 
  Minimize2, 
  Move, 
  Play, 
  Pause, 
  RotateCcw, 
  ListTodo, 
  Circle, 
  CheckCircle2, 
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
  Trash2
} from "lucide-react";

interface Track {
  title: string;
  artist: string;
  url: string;
  duration: number; // in seconds
}

interface Playlist {
  id: string;
  title: string;
  cover: string;
  tracks: Track[];
}

const PLAYLISTS: Playlist[] = [
  {
    id: "study-lofi",
    title: "Lofi Study Beats",
    cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=150&q=80",
    tracks: [
      { title: "Morning Reflection", artist: "Lofi Study", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", duration: 372 },
      { title: "Midnight Tea", artist: "Chill Beats", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", duration: 423 },
      { title: "Warm Cozy Blanket", artist: "Lofi Study", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", duration: 302 },
      { title: "Late Night Coding", artist: "Lofi Study", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3", duration: 280 },
      { title: "Lazy Afternoon", artist: "Chill Beats", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3", duration: 350 },
    ]
  },
  {
    id: "deep-focus",
    title: "Deep Focus Ambient",
    cover: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=150&q=80",
    tracks: [
      { title: "Stardust Whispers", artist: "Nebula", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", duration: 502 },
      { title: "Deep Forest Stream", artist: "Nature Sounds", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", duration: 360 },
      { title: "Cosmic Resonance", artist: "Nebula", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3", duration: 440 },
      { title: "Weightless Clouds", artist: "Deep Space", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3", duration: 480 },
    ]
  },
  {
    id: "synthwave",
    title: "Synthwave Focus",
    cover: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=150&q=80",
    tracks: [
      { title: "Cyber Sunset", artist: "Retro Runner", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3", duration: 320 },
      { title: "Neon Grid Speedrun", artist: "Synthwave Boy", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3", duration: 290 },
      { title: "Laser Grid Horizon", artist: "Retro Runner", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3", duration: 335 },
    ]
  },
  {
    id: "rainy-study",
    title: "Rainy Day Study",
    cover: "https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=150&q=80",
    tracks: [
      { title: "Window Drops", artist: "Rain Lofi", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3", duration: 250 },
      { title: "Foggy Glass Coffee", artist: "Rain Lofi", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3", duration: 345 },
      { title: "Cozy Cafe Rain", artist: "Rain Lofi", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3", duration: 295 },
    ]
  },
  {
    id: "classical-focus",
    title: "Classical Focus",
    cover: "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=150&q=80",
    tracks: [
      { title: "Symphony of Minds", artist: "Bach Remix", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3", duration: 412 },
      { title: "Nocturne Dreams", artist: "Chopin Chill", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", duration: 328 },
      { title: "Piano Chillout", artist: "Mozart Lofi", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", duration: 290 },
    ]
  },
  {
    id: "cafe-jazz",
    title: "Cafe Background",
    cover: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=150&q=80",
    tracks: [
      { title: "Espresso Jazz", artist: "Bistro Band", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", duration: 245 },
      { title: "Chilled Lounge", artist: "Bistro Band", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", duration: 310 },
      { title: "Parisian Accordion", artist: "Cafe De Paris", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", duration: 280 },
    ]
  }
];
import { Message, ActionItem, TodoTask, PomodoroState } from "./infinite-canvas";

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
}

export function CanvasTile({
  id,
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
  onResize,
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
  const [showTaskDropdown, setShowTaskDropdown] = useState(false);
  const [todoView, setTodoView] = useState<"list" | "matrix">("list");
  const [isClassifying, setIsClassifying] = useState(false);

  useEffect(() => {
    if (pomodoroState) {
      setFocusMins(Math.round(pomodoroState.focusDuration / 60));
      setBreakMins(Math.round(pomodoroState.breakDuration / 60));
      setLongBreakMins(Math.round((pomodoroState.longBreakDuration ?? 15 * 60) / 60));
      setLongBreakInterval(pomodoroState.longBreakInterval ?? 4);
      setAutoStartBreaks(pomodoroState.autoStartBreaks ?? false);
      setAutoStartFocus(pomodoroState.autoStartFocus ?? false);
    }
  }, [pomodoroState]);

  useEffect(() => {
    setIsMounted(true);
    const storedAnim = localStorage.getItem("decdo-pomo-animation");
    if (storedAnim === "ring" || storedAnim === "water" || storedAnim === "tree") {
      setAnimationType(storedAnim as any);
    }

    const handleAnimChange = (e: Event) => {
      const type = (e as CustomEvent).detail;
      if (type === "ring" || type === "water" || type === "tree") {
        setAnimationType(type);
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
        } catch (e) {}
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
        } catch (e) {}
      }
    };

    window.addEventListener("decdo-pomo-animation-change", handleAnimChange);
    window.addEventListener("decdo-media-settings-reloaded", reloadMediaSettings);
    window.addEventListener("decdo-todo-settings-reloaded", reloadTodoSettings);

    return () => {
      window.removeEventListener("decdo-pomo-animation-change", handleAnimChange);
      window.removeEventListener("decdo-media-settings-reloaded", reloadMediaSettings);
      window.removeEventListener("decdo-todo-settings-reloaded", reloadTodoSettings);
    };
  }, []);
  const [isDraggingLocal, setIsDraggingLocal] = useState(false);

  // Media Player States
  const [selectedPlaylistIdx, setSelectedPlaylistIdx] = useState(0);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlayingMedia, setIsPlayingMedia] = useState(false);
  const [mediaTime, setMediaTime] = useState(0);
  const [mediaVolume, setMediaVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);

  // Sync Media Player settings from localStorage on mount
  useEffect(() => {
    if (type !== "media" || !isMounted) return;
    const stored = localStorage.getItem("decdo-media-settings");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (typeof parsed.selectedPlaylistIdx === "number") setSelectedPlaylistIdx(parsed.selectedPlaylistIdx);
        if (typeof parsed.currentTrackIdx === "number") setCurrentTrackIdx(parsed.currentTrackIdx);
        if (typeof parsed.mediaVolume === "number") setMediaVolume(parsed.mediaVolume);
        if (typeof parsed.isMuted === "boolean") setIsMuted(parsed.isMuted);
      } catch (e) {}
    }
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
    const stored = localStorage.getItem("decdo-todo-settings");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.todoView === "list" || parsed.todoView === "matrix") {
          setTodoView(parsed.todoView);
        }
      } catch (e) {}
    }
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
    
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    
    const audio = audioRef.current;
    
    const updateTime = () => setMediaTime(audio.currentTime);
    const handleEnded = () => {
      const playlist = PLAYLISTS[selectedPlaylistIdx];
      setCurrentTrackIdx((prev) => (prev + 1) % playlist.tracks.length);
      setMediaTime(0);
    };

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [type, selectedPlaylistIdx]);

  useEffect(() => {
    if (type !== "media" || !audioRef.current) return;
    
    const audio = audioRef.current;
    const currentTrack = PLAYLISTS[selectedPlaylistIdx].tracks[currentTrackIdx];
    
    if (audio.src !== currentTrack.url) {
      audio.src = currentTrack.url;
      audio.load();
      if (isPlayingMedia) {
        audio.play().catch(err => console.log("Audio playback error:", err));
      }
    }
  }, [type, selectedPlaylistIdx, currentTrackIdx]);

  useEffect(() => {
    if (type !== "media" || !audioRef.current) return;
    const audio = audioRef.current;
    audio.volume = isMuted ? 0 : mediaVolume;
  }, [type, mediaVolume, isMuted]);

  useEffect(() => {
    if (type !== "media" || !audioRef.current) return;
    const audio = audioRef.current;
    if (isPlayingMedia) {
      audio.play().catch(err => console.log("Audio play error:", err));
    } else {
      audio.pause();
    }
  }, [type, isPlayingMedia]);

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
          <span className="text-2xl font-extrabold tracking-tight text-white">{formatTime(timeRemaining)}</span>
          <span className="text-[9px] uppercase font-bold text-white/40">{mode}</span>
        </div>
      );
    }

    if (showPomoSettings) {
      return (
        <div className="flex flex-col justify-between h-full py-1.5 px-2 text-white">
          <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2 flex-shrink-0">
            <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Timer Configurations</span>
            <button 
              onClick={() => setShowPomoSettings(false)}
              className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
            >
              Back
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto scrollbar-none pr-1 space-y-3.5 text-xs">
            {/* Durations Group */}
            <div className="space-y-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-white/40 uppercase font-black tracking-wider block">Session Durations (Mins)</span>
              
              <div className="flex justify-between items-center gap-2">
                <span className="text-white/60 text-[11px]">Focus:</span>
                <input 
                  type="number" min="1" max="120" value={focusMins}
                  onChange={(e) => setFocusMins(Number(e.target.value))}
                  className="w-14 bg-black/35 border border-white/10 px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-white"
                />
              </div>

              <div className="flex justify-between items-center gap-2">
                <span className="text-white/60 text-[11px]">Short Break:</span>
                <input 
                  type="number" min="1" max="60" value={breakMins}
                  onChange={(e) => setBreakMins(Number(e.target.value))}
                  className="w-14 bg-black/35 border border-white/10 px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-white"
                />
              </div>

              <div className="flex justify-between items-center gap-2">
                <span className="text-white/60 text-[11px]">Long Break:</span>
                <input 
                  type="number" min="1" max="60" value={longBreakMins}
                  onChange={(e) => setLongBreakMins(Number(e.target.value))}
                  className="w-14 bg-black/35 border border-white/10 px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-white"
                />
              </div>
            </div>

            {/* Cycles Group */}
            <div className="space-y-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-white/40 uppercase font-black tracking-wider block">Interval Cycles</span>
              <div className="flex justify-between items-center gap-2">
                <span className="text-white/60 text-[11px]">Cycles before Long Break:</span>
                <input 
                  type="number" min="1" max="12" value={longBreakInterval}
                  onChange={(e) => setLongBreakInterval(Number(e.target.value))}
                  className="w-14 bg-black/35 border border-white/10 px-1.5 py-1 rounded text-center text-xs outline-none focus:border-primary/50 text-white"
                />
              </div>
            </div>

            {/* Auto Start Flags */}
            <div className="space-y-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-white/40 uppercase font-black tracking-wider block">Automations</span>
              <div className="flex justify-between items-center">
                <span className="text-white/60 text-[11px]">Auto-start Breaks:</span>
                <input 
                  type="checkbox" checked={autoStartBreaks}
                  onChange={(e) => setAutoStartBreaks(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 bg-black/25 border-white/10 rounded cursor-pointer"
                />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-white/60 text-[11px]">Auto-start Focus:</span>
                <input 
                  type="checkbox" checked={autoStartFocus}
                  onChange={(e) => setAutoStartFocus(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 bg-black/25 border-white/10 rounded cursor-pointer"
                />
              </div>
            </div>

            {/* Animation Selector */}
            <div className="space-y-2 bg-white/5 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-white/40 uppercase font-black tracking-wider block">Progress Visual Style</span>
              <div className="grid grid-cols-3 gap-1 bg-black/25 p-0.5 rounded-lg border border-white/10">
                {(["ring", "water", "tree"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setAnimationType(t);
                      localStorage.setItem("decdo-pomo-animation", t);
                      try {
                        const stored = localStorage.getItem("decdo-pomo-settings");
                        const parsed = stored ? JSON.parse(stored) : {};
                        parsed.animationType = t;
                        localStorage.setItem("decdo-pomo-settings", JSON.stringify(parsed));
                        window.dispatchEvent(new Event("decdo-pomo-settings-changed"));
                      } catch (e) {}
                    }}
                    className={`py-1 text-[9px] font-bold rounded cursor-pointer transition-colors capitalize ${
                      animationType === t 
                        ? "bg-primary text-primary-foreground font-black" 
                        : "text-white/60 hover:text-white"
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
              localStorage.setItem("decdo-pomo-settings", JSON.stringify({
                focusDuration: focusMins * 60,
                breakDuration: breakMins * 60,
                longBreakDuration: longBreakMins * 60,
                longBreakInterval,
                autoStartBreaks,
                autoStartFocus,
                animationType
              }));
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
            <style dangerouslySetInnerHTML={{__html: `
              @keyframes wave-move {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .liquid-wave {
                animation: wave-move 6s linear infinite;
              }
            `}} />
            <div className={`relative ${visualSizeClass} border-2 border-white/20 rounded-b-2xl overflow-hidden bg-white/5 flex items-end shadow-inner`}>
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
              <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/5 pointer-events-none rounded-b-2xl" />
              <div className="absolute top-2 left-0 right-0 border-t border-dashed border-white/10 flex justify-between px-1.5 text-[6px] text-white/20">
                <span>GOAL</span>
                <span>100%</span>
              </div>
            </div>
            <span className={`font-black text-white/50 mt-1.5 ${isStretched ? "text-[11px]" : "text-[9px]"}`}>{Math.round(progress * 100)}% Hydrated</span>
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
            <span className={`font-bold text-white/50 mt-1 uppercase tracking-wider ${isStretched ? "text-[11px]" : "text-[9px]"}`}>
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
            <circle cx={ringCenter} cy={ringCenter} r={ringRadius} className="stroke-white/5 fill-transparent" strokeWidth="6" />
            <circle 
              cx={ringCenter} 
              cy={ringCenter} 
              r={ringRadius} 
              className={`fill-transparent transition-all duration-300 ${
                mode === "focus" 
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
            <span className={`font-black text-white/90 ${isStretched ? "text-xl" : "text-xs"}`}>{Math.round(percent * 100)}%</span>
            <span className={`uppercase tracking-wider text-white/40 mt-0.5 ${isStretched ? "text-[10px]" : "text-[8px]"}`}>{mode}</span>
          </div>
        </div>
      );
    };

    return (
      <div className="flex flex-col justify-between h-full py-1 text-white select-none">
        {/* Header section with Settings Gear */}
        <div className="flex justify-between items-center px-1">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">
              {mode === "focus" ? "Focus Session" : mode === "break" ? "Break Session" : "Long Break"}
            </span>
            <span className="text-4xl font-black mt-0.5 tracking-tight text-white">{formatTime(timeRemaining)}</span>
          </div>
          
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowPomoSettings(true)}
              className="p-1 rounded-lg border border-white/10 hover:border-white/20 text-white/60 hover:text-white cursor-pointer bg-white/5 transition-colors"
              title="Timer presets settings"
            >
              <Settings size={12} />
            </button>
            <span className={`text-[9px] uppercase font-black tracking-wider border px-2 py-0.5 rounded-full transition-all ${
              isRunning 
                ? "bg-primary/15 text-primary border-primary/20 animate-pulse" 
                : "bg-white/5 text-white/40 border-white/10"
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
        <div className="px-1 relative z-20">
          <button
            onClick={() => setShowTaskDropdown(!showTaskDropdown)}
            className="w-full flex items-center justify-between bg-white/5 border border-white/10 hover:border-white/20 px-2.5 py-1.5 rounded-xl text-[11px] text-white/80 hover:text-white cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-1.5 truncate">
              <Clock size={11} className={activeTask ? "text-primary animate-pulse" : "text-white/40"} />
              <span className="truncate">
                {activeTask ? `Active: ${activeTask.text}` : "Link task for pomodoro..."}
              </span>
            </div>
            <ChevronDown size={11} className={`text-white/40 transition-transform ${showTaskDropdown ? "rotate-180" : ""}`} />
          </button>

          {showTaskDropdown && (
            <div className="absolute left-0 right-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl z-30 max-h-36 overflow-y-auto scrollbar-none py-1">

              {todoTasks.filter(t => !t.completed).length === 0 ? (
                <div className="text-[9px] text-white/30 italic text-center py-2">No pending tasks. Create one!</div>
              ) : (
                todoTasks.filter(t => !t.completed).map(t => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onSetActivePomoTaskId?.(t.id);
                      setShowTaskDropdown(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 text-[11px] text-white/70 hover:text-white hover:bg-white/5 truncate cursor-pointer transition-colors"
                  >
                    {t.text}
                  </button>
                ))
              )}
            </div>
          )}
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
            className="h-8 w-8 rounded-xl border border-white/10 flex items-center justify-center hover:bg-white/5 cursor-pointer text-white/60 hover:text-white transition-colors"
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
          <span className="text-[10px] text-white/50 font-bold uppercase">{uncompletedCount} Tasks Left</span>
        </div>
      );
    }

    const renderTaskRow = (t: TodoTask) => {
      const isPomoActive = t.id === activePomoTaskId;
      return (
        <div 
          key={t.id}
          className={`flex items-center justify-between bg-white/5 border border-white/5 hover:border-white/10 px-2.5 py-1.5 rounded-xl text-xs transition-all ${
            t.completed ? "opacity-45" : ""
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button 
              onClick={() => onToggleTodoTask?.(t.id)}
              className="text-white/40 hover:text-white transition-colors cursor-pointer flex-shrink-0"
            >
              {t.completed ? (
                <CheckSquare size={14} className="text-primary" />
              ) : (
                <Circle size={14} className="text-white/30 hover:border-primary/50" />
              )}
            </button>
            
            <div className="flex flex-col min-w-0 flex-1">
              <span className={`truncate text-white font-medium ${t.completed ? "line-through text-white/40" : ""}`}>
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
              className={`p-1 rounded hover:bg-white/5 transition-colors cursor-pointer ${
                t.pinned ? "text-amber-400" : "text-white/20 hover:text-white/40"
              }`}
              title={t.pinned ? "Unpin task" : "Pin to Top 3 Priorities"}
            >
              <Star size={11} fill={t.pinned ? "currentColor" : "none"} />
            </button>

            <button
              onClick={() => onToggleTodoAttribute?.(t.id, "important")}
              className={`p-1 rounded hover:bg-white/5 transition-colors cursor-pointer ${
                t.important ? "text-orange-400" : "text-white/20 hover:text-white/40"
              }`}
              title="Toggle Important"
            >
              <ShieldAlert size={11} />
            </button>

            <button
              onClick={() => onToggleTodoAttribute?.(t.id, "urgent")}
              className={`p-1 rounded hover:bg-white/5 transition-colors cursor-pointer ${
                t.urgent ? "text-red-400" : "text-white/20 hover:text-white/40"
              }`}
              title="Toggle Urgent"
            >
              <Flame size={11} />
            </button>

            <button
              onClick={() => onDeleteTodoTask?.(t.id)}
              className="p-1 rounded hover:bg-red-500/10 text-white/20 hover:text-red-400 transition-colors cursor-pointer"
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
          className="flex items-center justify-between bg-white/5 hover:bg-white/10 px-2 py-1.5 rounded-lg cursor-pointer transition-all border border-transparent hover:border-white/5 text-[10px]"
        >
          <span className="truncate text-white font-medium flex-1 pr-1">
            {t.text}
          </span>
          {isPomoActive && (
            <Clock size={8} className="text-primary animate-pulse flex-shrink-0" />
          )}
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
      <div className="flex flex-col h-full py-1 text-white gap-2 min-h-0">
        {/* Toggle Pill Segment Selector */}
        <div className="flex items-center justify-between text-[10px] font-bold text-white/40 uppercase border-b border-white/5 pb-2 flex-shrink-0">
          <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg border border-white/10">
            <button
              onClick={() => setTodoView("list")}
              className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all ${
                todoView === "list" ? "bg-primary text-primary-foreground font-black" : "text-white/50 hover:text-white"
              }`}
            >
              <List size={10} />
              <span>List</span>
            </button>
            <button
              onClick={async () => {
                if (todoView !== "matrix") {
                  setIsClassifying(true);
                  await onAutoTagTasks?.();
                  setTimeout(() => {
                    setIsClassifying(false);
                    setTodoView("matrix");
                  }, 1200);
                }
              }}
              className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all ${
                todoView === "matrix" ? "bg-primary text-primary-foreground font-black" : "text-white/50 hover:text-white"
              }`}
            >
              <LayoutGrid size={10} />
              <span>Matrix</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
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
            <div className="absolute inset-0 bg-[#0d2e31]/95 flex flex-col items-center justify-center gap-2.5 z-30 animate-fade-in">
              <div className="relative flex items-center justify-center">
                <Loader2 size={32} className="text-primary animate-spin" />
                <Sparkles size={14} className="text-primary absolute animate-pulse" />
              </div>
              <div className="flex flex-col items-center gap-0.5 px-4 text-center">
                <span className="text-[10px] font-black text-white/95 uppercase tracking-widest animate-pulse">AI Agent Reasoning</span>
                <span className="text-[9px] text-white/40 max-w-[200px]">Classifying tasks into Eisenhower quadrants based on context...</span>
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
                  <div className="text-[10px] text-white/20 italic border border-dashed border-white/5 bg-white/5 p-3 rounded-xl text-center">
                    Star a task to pin it as a daily priority.
                  </div>
                ) : (
                  pinnedTasks.map(renderTaskRow)
                )}
              </div>

              {/* Other Tasks Section */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1 pl-1 mb-0.5 text-[10px] font-black text-white/40 uppercase tracking-widest">
                  <ListTodo size={10} />
                  <span>All Other Tasks</span>
                </div>
                {otherTasks.length === 0 ? (
                  <div className="text-[10px] text-white/20 italic text-center py-4">No other tasks.</div>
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
                  <span className="text-[8px] text-primary/50">Urgent + Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad1.length === 0 ? (
                    <span className="text-[9px] text-white/20 italic block text-center py-2">Empty</span>
                  ) : (
                    quad1.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q2: Delegate (Urgent & Not Important) */}
              <div className="bg-white/5 border border-white/5 rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-red-400 uppercase tracking-wider flex items-center gap-1">
                    <Clock size={10} />
                    <span>Delegate</span>
                  </span>
                  <span className="text-[8px] text-white/30">Urgent + Non-Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad2.length === 0 ? (
                    <span className="text-[9px] text-white/20 italic block text-center py-2">Empty</span>
                  ) : (
                    quad2.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q3: Schedule (Important & Not Urgent) */}
              <div className="bg-white/5 border border-white/5 rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-orange-400 uppercase tracking-wider flex items-center gap-1">
                    <Calendar size={10} />
                    <span>Schedule</span>
                  </span>
                  <span className="text-[8px] text-white/30">Non-Urgent + Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad3.length === 0 ? (
                    <span className="text-[9px] text-white/20 italic block text-center py-2">Empty</span>
                  ) : (
                    quad3.map(renderMatrixItem)
                  )}
                </div>
              </div>

              {/* Q4: Eliminate (Not Urgent & Not Important) */}
              <div className="bg-white/5 border border-white/5 rounded-xl p-2 flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1.5 flex-shrink-0">
                  <span className="font-extrabold text-white/40 uppercase tracking-wider flex items-center gap-1">
                    <Circle size={10} />
                    <span>Eliminate</span>
                  </span>
                  <span className="text-[8px] text-white/25">Non-Urgent/Imp</span>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col gap-1 min-h-0">
                  {quad4.length === 0 ? (
                    <span className="text-[9px] text-white/20 italic block text-center py-2">Empty</span>
                  ) : (
                    quad4.map(renderMatrixItem)
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input creation form */}
        <form onSubmit={handleAddTodo} className="flex gap-1.5 mt-auto pt-2 border-t border-white/5 flex-shrink-0">
          <input 
            type="text" 
            placeholder="Add new task..." 
            value={newTodoText}
            onChange={(e) => setNewTodoText(e.target.value)}
            className="flex-1 bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-lg text-xs outline-none focus:border-primary/50 text-white placeholder-white/20"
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
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom of chat
    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMessages]);

    if (currentSize === "small") {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-1.5 text-white">
          <Bot size={24} className="text-primary animate-pulse" />
          <span className="text-[10px] text-white/50 font-bold uppercase">{chatMessages.length} Messages</span>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full text-white min-h-0">
        {/* Chat history log takes full space */}
        <div className="flex-1 flex flex-col min-h-0 bg-black/15 border border-white/5 rounded-xl p-3">
          <div className="flex-1 overflow-y-auto scrollbar-none space-y-3.5 pr-1 py-1">
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                {msg.sender === "ai" && (
                  <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0 theme-transition">
                    <Bot size={13} />
                  </div>
                )}
                <div className="flex flex-col max-w-[80%]">
                  <div className={`text-xs px-3.5 py-2.5 rounded-2xl leading-relaxed ${
                    msg.sender === "user" 
                      ? "bg-primary text-primary-foreground font-semibold rounded-tr-none shadow-md shadow-primary/5 theme-transition" 
                      : "bg-white/5 border border-white/5 text-white/90 rounded-tl-none"
                  }`}>
                    {msg.text || (msg.isTyping && (
                      <div className="flex items-center gap-1.5 text-white/50">
                        <Loader2 size={11} className="animate-spin" />
                        <span>Thinking...</span>
                      </div>
                    ))}
                  </div>
                  {/* Timestamp & Model Badge */}
                  <div className={`flex items-center gap-1.5 mt-1 px-1 text-[8px] text-white/30 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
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
                  <div className="h-7 w-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/60 flex-shrink-0">
                    <User size={13} />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>
    );
  };

  // 4. Ambient Media Player Widget Renderer
  const renderMediaContent = () => {
    const playlist = PLAYLISTS[selectedPlaylistIdx];
    const track = playlist.tracks[currentTrackIdx];
    const trackDuration = track.duration;

    const formatTime = (time: number) => {
      const mins = Math.floor(time / 60);
      const secs = Math.floor(time % 60);
      return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    };

    if (currentSize === "small") {
      return (
        <div className="flex flex-col h-full justify-between p-1 text-white gap-2 select-none">
          <div className="flex items-center gap-3">
            <img 
              src={playlist.cover} 
              alt={playlist.title} 
              className="w-14 h-14 rounded-lg object-cover shadow-md border border-white/10"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate text-primary">{track.title}</div>
              <div className="text-[10px] text-white/50 truncate font-semibold">{track.artist}</div>
            </div>
          </div>
          
          <div className="flex items-center justify-between bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
            <button 
              onClick={handlePrevTrack} 
              className="text-white/60 hover:text-white transition-colors cursor-pointer"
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
              onClick={handleNextTrack} 
              className="text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <SkipForward size={14} />
            </button>
          </div>
        </div>
      );
    }

    const isStretchedMedia = height > 500;

    return (
      <div className="flex flex-col h-full text-white min-h-0 select-none">
        {/* Top part (60% height) */}
        <div className="h-[60%] flex gap-4 bg-white/5 p-3 rounded-xl border border-white/5 items-center flex-shrink-0">
          {/* Left cover art */}
          <div className="relative flex-shrink-0">
            <img 
              src={playlist.cover} 
              alt={playlist.title} 
              className={`${isStretchedMedia ? "w-28 h-28" : "w-24 h-24"} rounded-xl object-cover shadow-lg border border-white/10 transition-transform duration-500`}
            />
            <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/60 to-transparent pointer-events-none flex items-end justify-center pb-1">
              <Music size={12} className="text-white/75 animate-bounce" style={{ animationDelay: '0.2s' }} />
            </div>
          </div>

          {/* Right controls */}
          <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-1">
            <div className="min-w-0">
              <div className={`${isStretchedMedia ? "text-base" : "text-sm"} font-black tracking-tight truncate text-primary`}>{track.title}</div>
              <div className={`${isStretchedMedia ? "text-xs" : "text-[11px]"} text-white/50 truncate font-semibold`}>{track.artist} • {playlist.title}</div>
            </div>

            {/* Progress Slider */}
            <div className="flex flex-col gap-1 my-1">
              <input 
                type="range"
                min={0}
                max={trackDuration}
                value={mediaTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMediaTime(val);
                  if (audioRef.current) {
                    audioRef.current.currentTime = val;
                  }
                }}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <div className="flex justify-between text-[9px] text-white/40 font-mono">
                <span>{formatTime(mediaTime)}</span>
                <span>{formatTime(trackDuration)}</span>
              </div>
            </div>

            {/* Playback Controls & Volume */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <button 
                  onClick={handlePrevTrack} 
                  className="text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipBack size={16} />
                </button>
                <button 
                  onClick={() => setIsPlayingMedia(!isPlayingMedia)} 
                  className="w-9 h-9 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-md cursor-pointer"
                >
                  {isPlayingMedia ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                </button>
                <button 
                  onClick={handleNextTrack} 
                  className="text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipForward size={16} />
                </button>
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-1.5 pl-2 border-l border-white/5">
                <button 
                  onClick={() => setIsMuted(!isMuted)} 
                  className="text-white/40 hover:text-white transition-colors cursor-pointer"
                >
                  {isMuted || mediaVolume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
                <input 
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={isMuted ? 0 : mediaVolume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setMediaVolume(val);
                    setIsMuted(false);
                  }}
                  className="w-16 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom part (40% height) */}
        <div className="h-[40%] flex flex-col justify-end min-h-0 mt-3 gap-1.5 flex-1">
          <div className="text-[10px] font-black text-white/40 uppercase tracking-widest pl-1">
            Select Ambient Vibe
          </div>
          
          {/* Horizontal scrollable playlists */}
          <div className="flex-1 overflow-x-auto scrollbar-none flex gap-2.5 py-0.5">
            {PLAYLISTS.map((pl, idx) => {
              const isActive = selectedPlaylistIdx === idx;
              return (
                <button
                  key={pl.id}
                  onClick={() => {
                    setSelectedPlaylistIdx(idx);
                    setCurrentTrackIdx(0);
                    setIsPlayingMedia(true);
                  }}
                  className={`flex-shrink-0 ${isStretchedMedia ? "w-28" : "w-24"} h-full bg-white/5 rounded-xl border flex flex-col items-center justify-between p-1.5 text-center cursor-pointer transition-all hover:bg-white/10 ${
                    isActive ? "border-primary bg-primary/10 animate-pulse-slow" : "border-white/5"
                  }`}
                >
                  <img 
                    src={pl.cover} 
                    alt={pl.title} 
                    className={`${isStretchedMedia ? "w-16 h-16" : "w-14 h-14"} rounded-lg object-cover shadow-sm border border-white/10`}
                  />
                  <span className={`text-[9px] font-bold tracking-tight truncate w-full pl-0.5 ${isActive ? "text-primary font-extrabold" : "text-white/70"}`}>
                    {pl.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`absolute pointer-events-auto bg-[#0d2e31] rounded-2xl border flex flex-col shadow-2xl transition-shadow ${
        isFocused 
          ? "border-primary shadow-primary/10 ring-2 ring-primary/25" 
          : "border-white/10 hover:border-white/20"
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
        className="flex items-center justify-between p-3.5 border-b border-white/5 cursor-grab active:cursor-grabbing select-none hover:bg-white/5 rounded-t-2xl flex-shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Move size={12} className="text-primary theme-transition" />
          <span className="text-[10px] font-extrabold text-white/90 truncate uppercase tracking-widest">{title}</span>
        </div>

        {type === "agent-chat" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onClearChatHistory) onClearChatHistory();
              else window.dispatchEvent(new Event("decdo-clear-chat-history"));
            }}
            className="flex items-center gap-1.5 text-[9px] font-bold text-white/40 hover:text-red-400 bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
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
