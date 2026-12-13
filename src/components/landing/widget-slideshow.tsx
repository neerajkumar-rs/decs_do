"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  Bot,
  LayoutGrid,
  Music,
  Maximize2,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Square,
  Sparkles,
  Volume2,
  VolumeX,
  SkipForward,
  SkipBack,
  List,
  Plus,
  Send,
  User,
  Star,
  Flame as FlameIcon,
  ShieldAlert,
} from "lucide-react";

interface SlideData {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  accentColor: string;
}

const SLIDES: SlideData[] = [
  {
    id: "pomodoro",
    badge: "Focus Engine",
    title: "Reactive Pomodoro & Hydration Glass",
    subtitle: "Synchronized with active tasks, liquid progress visualizer, session analytics, and daily focus streaks.",
    icon: Flame,
    accentColor: "from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400",
  },
  {
    id: "kanban",
    badge: "Task Matrix",
    title: "Todo Matrix & Eisenhower Quadrants",
    subtitle: "Switch seamlessly between compact List View and 4-Quadrant Priority Matrix with auto-classification.",
    icon: LayoutGrid,
    accentColor: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400",
  },
  {
    id: "agent",
    badge: "Autonomous AI",
    title: "AI Workspace Orchestrator",
    subtitle: "Natural language workspace assistant that manages lists, coordinates focus timers, and rearranges tiles.",
    icon: Bot,
    accentColor: "from-purple-500/20 to-indigo-500/20 border-purple-500/30 text-purple-400",
  },
  {
    id: "audio",
    badge: "Flow State Audio",
    title: "Ambient Media & Custom Audio Player",
    subtitle: "Stream binaural lofi, brown noise, or paste any custom YouTube audio URL directly into your cockpit player.",
    icon: Music,
    accentColor: "from-cyan-500/20 to-blue-500/20 border-cyan-500/30 text-cyan-400",
  },
  {
    id: "canvas",
    badge: "Zoomable Cockpit",
    title: "Infinite 2D Workspace Canvas",
    subtitle: "Pan, zoom, resize, and freely arrange your modular tiles on an infinite, distraction-free grid.",
    icon: Maximize2,
    accentColor: "from-pink-500/20 to-rose-500/20 border-pink-500/30 text-pink-400",
  },
];

// Exact playlists from workspace canvas-tile.tsx
const PLAYLISTS = [
  {
    id: "brainwash-lofi",
    title: "Brainwash Lofi (Binaural)",
    artist: "Brainy Audio",
    youtubeId: "WPni755-Krg",
    trackTitle: "432Hz Brainwash Lofi Study",
  },
  {
    id: "brown-noise",
    title: "Brown Noise (Deep Focus)",
    artist: "Deep Noise Shield",
    youtubeId: "RqzGzwTY-6w",
    trackTitle: "Pure Brown Noise 10 Hours",
  },
  {
    id: "rainy-study",
    title: "Rainy Day Study",
    artist: "Lofi Cafe",
    youtubeId: "lTRiuFIWV54",
    trackTitle: "Rainy Night Coffee Shop Lofi",
  },
  {
    id: "synthwave",
    title: "Synthwave Cyber Focus",
    artist: "Retro Runner",
    youtubeId: "4xDzrJKXOOY",
    trackTitle: "Cyber Sunset Coding",
  },
];

const getYoutubeThumbnail = (youtubeId: string) => `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;

export function WidgetSlideshow() {
  const [activeTab, setActiveTab] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  // Widget 1: Pomodoro Interactive State
  const [timerRunning, setTimerRunning] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(1485); // 24:45
  const [pomoProgress] = useState(0.65);
  const [pomoAnimType, setPomoAnimType] = useState<"water" | "ring">("water");

  // Widget 2: Todo Interactive State
  const [todoView, setTodoView] = useState<"list" | "matrix">("list");
  const [todoTasks, setTodoTasks] = useState([
    { id: "1", text: "Design high-converting landing page", completed: true, urgent: true, important: true },
    { id: "2", text: "Configure Supabase cloud sync & auth", completed: true, urgent: false, important: true },
    { id: "3", text: "Test responsive infinite canvas zoom", completed: false, urgent: true, important: false },
    { id: "4", text: "Optimize lofi audio stream player", completed: false, urgent: false, important: false },
  ]);

  // Widget 3: AI Chat Interactive State
  const [chatMessages] = useState([
    { role: "user", text: "Organize my workspace for deep focus session." },
    { role: "assistant", text: "I've started your 25-minute Pomodoro timer, linked your top priority task, and activated Brainwash Lofi beats." },
  ]);

  // Widget 4: Media Interactive State (1:1 with CanvasTile.tsx)
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlayingMedia, setIsPlayingMedia] = useState(true);
  const [mediaVolume, setMediaVolume] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);
  const [customInputUrl, setCustomInputUrl] = useState("");

  // Widget 5: Canvas Zoom
  const [canvasZoom, setCanvasZoom] = useState(100);

  // Auto advance timer
  useEffect(() => {
    if (isPaused) return;

    const INTERVAL = 50;
    const TOTAL_TIME = 6000;
    const increment = (INTERVAL / TOTAL_TIME) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveTab((current) => (current + 1) % SLIDES.length);
          return 0;
        }
        return prev + increment;
      });
    }, INTERVAL);

    return () => clearInterval(timer);
  }, [isPaused, activeTab]);

  const handleSelectTab = (index: number) => {
    setActiveTab(index);
    setProgress(0);
  };

  const toggleTask = (id: string) => {
    setTodoTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const currentSlide = SLIDES[activeTab];
  const activePlaylistTrack = PLAYLISTS[currentTrackIdx];
  const coverArtUrl = getYoutubeThumbnail(activePlaylistTrack.youtubeId);

  return (
    <section className="w-full max-w-6xl mx-auto px-4 py-16 z-10 relative">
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

      {/* Section Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full text-[10px] font-black uppercase tracking-widest text-primary mb-3">
          <Sparkles size={11} /> 1:1 Workspace Replica Showcase
        </div>
        <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
          Identical Tools. Zero Surprises.
        </h2>
        <p className="text-xs sm:text-sm text-white/50 max-w-xl mx-auto mt-2 font-medium">
          What you see below is an exact 1:1 replica of the tools inside your DECS.DO cockpit workspace. Try interacting with them!
        </p>
      </div>

      {/* Main Container */}
      <div
        className="rounded-3xl border border-white/10 bg-[#072428]/90 backdrop-blur-xl shadow-2xl p-4 sm:p-8 relative overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Top Progress Indicator */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-primary to-purple-400 transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Tab Navigation Bar */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 mb-6 no-scrollbar">
          {SLIDES.map((slide, idx) => {
            const Icon = slide.icon;
            const isActive = idx === activeTab;
            return (
              <button
                key={slide.id}
                onClick={() => handleSelectTab(idx)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-white/15 text-white border border-white/20 shadow-lg scale-105"
                    : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80 border border-transparent"
                }`}
              >
                <Icon
                  size={14}
                  className={isActive ? "text-primary animate-pulse" : "text-white/40"}
                />
                <span>{slide.badge}</span>
              </button>
            );
          })}
        </div>

        {/* Slide Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[420px]">
          {/* Left Text Column */}
          <div className="lg:col-span-5 flex flex-col justify-center gap-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-3"
              >
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r border rounded-full text-[10px] font-black uppercase tracking-widest w-fit ${currentSlide.accentColor}`}
                >
                  <currentSlide.icon size={12} />
                  <span>{currentSlide.badge}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight">
                  {currentSlide.title}
                </h3>

                <p className="text-xs sm:text-sm text-white/60 leading-relaxed font-medium">
                  {currentSlide.subtitle}
                </p>

                <div className="flex items-center gap-3 pt-4">
                  <button
                    onClick={() =>
                      handleSelectTab(
                        (activeTab - 1 + SLIDES.length) % SLIDES.length
                      )
                    }
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white cursor-pointer transition-all"
                    title="Previous Slide"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() =>
                      handleSelectTab((activeTab + 1) % SLIDES.length)
                    }
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white cursor-pointer transition-all"
                    title="Next Slide"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <span className="text-[11px] font-bold text-white/40 uppercase tracking-widest pl-2">
                    {activeTab + 1} / {SLIDES.length}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: Exact Replica Workspace Canvas Tile */}
          <div className="lg:col-span-7 flex justify-center items-center">
            {/* Real Workspace Canvas Tile Frame */}
            <div className="w-full max-w-lg bg-[#0a2f34] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[400px]">
              
              {/* Workspace Tile Header Bar (Identical to CanvasTile.tsx) */}
              <div className="bg-black/40 px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-primary/20 text-primary">
                    <currentSlide.icon size={13} />
                  </div>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {currentSlide.title.split("&")[0]}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                    Workspace Tile
                  </span>
                </div>
              </div>

              {/* Tile Content Area */}
              <div className="p-4 flex-1 overflow-y-auto flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  
                  {/* 1. POMODORO TILE REPLICA */}
                  {activeTab === 0 && (
                    <motion.div
                      key="tile-pomo"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center justify-between h-full py-1"
                    >
                      {/* Linked Task Bar */}
                      <div className="w-full bg-white/5 border border-white/10 p-2 rounded-xl flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2 truncate">
                          <Flame size={13} className="text-amber-400 shrink-0" />
                          <span className="text-white/60 text-[10px] font-bold uppercase tracking-wider shrink-0">Linked:</span>
                          <span className="text-white font-medium truncate">Design landing page slideshow</span>
                        </div>
                        <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-md">
                          Deep Focus
                        </span>
                      </div>

                      {/* Visual Hydration Glass or Ring Animation */}
                      {pomoAnimType === "water" ? (
                        <div className="relative flex flex-col items-center justify-center my-1">
                          <div className="relative w-32 h-32 border-2 border-white/20 rounded-b-2xl overflow-hidden bg-black/30 flex items-end shadow-inner">
                            <div
                              className="absolute bottom-0 left-0 right-0 w-full bg-gradient-to-t from-amber-500/80 to-amber-400/40 transition-all duration-500"
                              style={{ height: `${pomoProgress * 100}%` }}
                            >
                              <div className="absolute -top-1.5 left-0 w-[200%] h-2.5 overflow-hidden flex liquid-wave">
                                <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="w-full h-full fill-current text-amber-400 opacity-90">
                                  <path d="M 0 10 Q 25 5 50 10 T 100 10 L 100 20 L 0 20 Z" />
                                </svg>
                                <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="w-full h-full fill-current text-amber-400 opacity-90">
                                  <path d="M 0 10 Q 25 5 50 10 T 100 10 L 100 20 L 0 20 Z" />
                                </svg>
                              </div>
                            </div>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
                              <span className="text-2xl font-black text-white font-mono drop-shadow-md">
                                {Math.floor(timerSeconds / 60)}:
                                {String(timerSeconds % 60).padStart(2, "0")}
                              </span>
                              <span className="text-[9px] font-black uppercase text-amber-200 tracking-widest mt-0.5">
                                {Math.round(pomoProgress * 100)}% Hydrated
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="relative flex items-center justify-center my-2">
                          <svg className="w-36 h-36 -rotate-90 transform">
                            <circle cx="72" cy="72" r="60" stroke="currentColor" strokeWidth="8" className="text-white/10" fill="transparent" />
                            <circle cx="72" cy="72" r="60" stroke="currentColor" strokeWidth="8" strokeDasharray="377" strokeDashoffset="130" className="text-amber-400 transition-all duration-500" fill="transparent" />
                          </svg>
                          <div className="absolute flex flex-col items-center">
                            <span className="text-3xl font-black text-white font-mono">24:45</span>
                            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">Focus Session</span>
                          </div>
                        </div>
                      )}

                      {/* Controls Bar */}
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setTimerRunning(!timerRunning)}
                          className="px-6 py-2 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer transition-all"
                        >
                          {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                          <span>{timerRunning ? "Pause" : "Start Focus"}</span>
                        </button>

                        <button
                          onClick={() => setTimerSeconds(1500)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 border border-white/10 cursor-pointer"
                          title="Reset Timer"
                        >
                          <RotateCcw size={13} />
                        </button>

                        <button
                          onClick={() => setPomoAnimType(pomoAnimType === "water" ? "ring" : "water")}
                          className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 text-[10px] font-bold uppercase tracking-wider border border-white/10 cursor-pointer"
                        >
                          Style: {pomoAnimType === "water" ? "Glass" : "Ring"}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* 2. TODO MATRIX TILE REPLICA */}
                  {activeTab === 1 && (
                    <motion.div
                      key="tile-todo"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col gap-3 h-full justify-between"
                    >
                      {/* View Switcher Header */}
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                          <button
                            onClick={() => setTodoView("list")}
                            className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1.5 transition-all ${
                              todoView === "list" ? "bg-primary text-primary-foreground font-black" : "text-white/50 hover:text-white"
                            }`}
                          >
                            <List size={11} /> List
                          </button>
                          <button
                            onClick={() => setTodoView("matrix")}
                            className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1.5 transition-all ${
                              todoView === "matrix" ? "bg-primary text-primary-foreground font-black" : "text-white/50 hover:text-white"
                            }`}
                          >
                            <LayoutGrid size={11} /> Eisenhower Matrix
                          </button>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold">
                          {todoTasks.filter(t => t.completed).length}/{todoTasks.length} Completed
                        </span>
                      </div>

                      {/* Content: List View or Eisenhower Matrix View */}
                      {todoView === "list" ? (
                        <div className="flex flex-col gap-2 overflow-y-auto pr-1">
                          {todoTasks.map((t) => (
                            <div
                              key={t.id}
                              onClick={() => toggleTask(t.id)}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                t.completed
                                  ? "bg-emerald-500/10 border-emerald-500/20 text-white/40 line-through"
                                  : "bg-white/5 border-white/10 text-white/90 hover:border-white/20"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 text-xs font-semibold truncate">
                                {t.completed ? (
                                  <CheckSquare size={14} className="text-emerald-400 shrink-0" />
                                ) : (
                                  <Square size={14} className="text-white/40 shrink-0" />
                                )}
                                <span className="truncate">{t.text}</span>
                              </div>

                              <div className="flex items-center gap-1">
                                {t.urgent && (
                                  <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                                    Urgent
                                  </span>
                                )}
                                {t.important && (
                                  <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                    Important
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        /* Eisenhower 4-Quadrant Matrix */
                        <div className="grid grid-cols-2 gap-2 flex-1">
                          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-2.5 flex flex-col gap-1">
                            <span className="text-[9px] font-black uppercase tracking-wider text-red-300 flex items-center gap-1">
                              <ShieldAlert size={10} /> Q1: Urgent & Important
                            </span>
                            <div className="text-[10px] text-white/80 bg-black/30 p-1.5 rounded font-medium">
                              Design high-converting landing page
                            </div>
                          </div>

                          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 flex flex-col gap-1">
                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                              <Star size={10} /> Q2: Important (Not Urgent)
                            </span>
                            <div className="text-[10px] text-white/80 bg-black/30 p-1.5 rounded font-medium">
                              Configure Supabase cloud sync
                            </div>
                          </div>

                          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-2.5 flex flex-col gap-1">
                            <span className="text-[9px] font-black uppercase tracking-wider text-blue-300 flex items-center gap-1">
                              <FlameIcon size={10} /> Q3: Urgent (Delegate)
                            </span>
                            <div className="text-[10px] text-white/80 bg-black/30 p-1.5 rounded font-medium">
                              Test responsive infinite canvas
                            </div>
                          </div>

                          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col gap-1">
                            <span className="text-[9px] font-black uppercase tracking-wider text-white/40 flex items-center gap-1">
                              Q4: Backlog
                            </span>
                            <div className="text-[10px] text-white/60 bg-black/30 p-1.5 rounded font-medium">
                              Optimize lofi audio stream player
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Add task bar input simulation */}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value="Add new workspace task..."
                          className="flex-1 bg-black/30 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-white/40 outline-none"
                        />
                        <button className="px-3 py-1.5 bg-primary text-primary-foreground font-black text-xs rounded-xl flex items-center gap-1 cursor-pointer">
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* 3. AI AGENT TILE REPLICA */}
                  {activeTab === 2 && (
                    <motion.div
                      key="tile-agent"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col justify-between h-full gap-3"
                    >
                      {/* Chat Messages Log */}
                      <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1">
                        {chatMessages.map((msg, i) => (
                          <div
                            key={i}
                            className={`flex gap-2.5 max-w-[90%] ${
                              msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                            }`}
                          >
                            <div className={`h-7 w-7 rounded-xl flex items-center justify-center shrink-0 ${
                              msg.role === "user" ? "bg-white/10 text-white" : "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                            }`}>
                              {msg.role === "user" ? <User size={13} /> : <Bot size={13} />}
                            </div>
                            <div className={`p-2.5 rounded-2xl text-xs font-medium ${
                              msg.role === "user"
                                ? "bg-primary text-primary-foreground rounded-tr-none"
                                : "bg-white/5 border border-white/10 text-white/90 rounded-tl-none"
                            }`}>
                              {msg.text}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Prompt Input Bar Simulation */}
                      <div className="flex items-center gap-2 bg-black/40 border border-white/15 p-2 rounded-2xl">
                        <Bot size={14} className="text-purple-400 ml-1 shrink-0" />
                        <input
                          type="text"
                          readOnly
                          value="Ask AI to resize tiles or create tasks..."
                          className="flex-1 bg-transparent text-xs text-white/40 outline-none"
                        />
                        <button className="p-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white cursor-pointer shadow-md">
                          <Send size={12} />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* 4. MEDIA PLAYER TILE REPLICA (EXACT 1:1 WITH CanvasTile.tsx) */}
                  {activeTab === 3 && (
                    <motion.div
                      key="tile-media"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col justify-between h-full select-none gap-2"
                    >
                      {/* Personalized YouTube Custom Input Bar (1:1 with CanvasTile.tsx) */}
                      <div className="flex items-center gap-1.5 bg-black/30 border border-white/10 px-2.5 py-1.5 rounded-xl flex-shrink-0">
                        <input
                          type="text"
                          placeholder="Paste YouTube audio or playlist link..."
                          value={customInputUrl}
                          onChange={(e) => setCustomInputUrl(e.target.value)}
                          className="bg-transparent text-[11px] text-white placeholder:text-white/30 focus:outline-none flex-1 font-mono"
                        />
                        <button
                          onClick={() => {
                            if (customInputUrl.trim()) {
                              alert("Custom YouTube audio added!");
                              setCustomInputUrl("");
                            }
                          }}
                          className="text-[10px] font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 px-2 py-1 rounded-lg transition-colors cursor-pointer flex-shrink-0"
                        >
                          + Add Track
                        </button>
                      </div>

                      {/* Live Thumbnail & Track Showcase Block (1:1 Centered CanvasTile Layout) */}
                      <div className="flex-1 min-h-0 px-4 py-3 rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden bg-black/40 shadow-inner">
                        {/* Blur Background Ambient Image */}
                        <img
                          src={coverArtUrl}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover filter blur-sm opacity-20 scale-105 pointer-events-none transition-all duration-700"
                        />

                        {/* Centered Audio Player Layout */}
                        <div className="flex items-center justify-center gap-4 z-10 max-w-full">
                          {/* Front Cover Thumbnail */}
                          <div className="relative flex-shrink-0">
                            <img
                              src={coverArtUrl}
                              alt={activePlaylistTrack.trackTitle}
                              className="w-20 h-20 rounded-2xl object-cover shadow-2xl border border-white/20 hover:scale-105 transition-transform"
                            />
                            {isPlayingMedia && (
                              <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/70 to-transparent pointer-events-none flex items-end justify-center pb-2">
                                <Music size={14} className="text-primary animate-bounce" />
                              </div>
                            )}
                          </div>

                          {/* Vertical Separator Line */}
                          <div className="w-[1px] h-16 bg-gradient-to-b from-transparent via-white/20 to-transparent flex-shrink-0" />

                          {/* Track Details & Playback Controls */}
                          <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center">
                            <div className="min-w-0 w-full px-1">
                              <div className="text-xs sm:text-sm font-black tracking-tight truncate text-primary drop-shadow">
                                {activePlaylistTrack.trackTitle}
                              </div>
                              <div className="text-[10px] text-white/50 truncate font-semibold mt-0.5">
                                {activePlaylistTrack.artist} • {activePlaylistTrack.title}
                              </div>
                            </div>

                            {/* Centered Controls Row */}
                            <div className="flex items-center justify-center gap-2.5 mt-2.5">
                              <button
                                onClick={() =>
                                  setCurrentTrackIdx(
                                    (currentTrackIdx - 1 + PLAYLISTS.length) % PLAYLISTS.length
                                  )
                                }
                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-all cursor-pointer"
                                title="Previous Track"
                              >
                                <SkipBack size={13} />
                              </button>

                              <button
                                onClick={() => setIsPlayingMedia(!isPlayingMedia)}
                                className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-xl cursor-pointer"
                                title={isPlayingMedia ? "Pause Audio" : "Play Audio"}
                              >
                                {isPlayingMedia ? (
                                  <Pause size={15} fill="currentColor" />
                                ) : (
                                  <Play size={15} fill="currentColor" className="ml-0.5" />
                                )}
                              </button>

                              <button
                                onClick={() =>
                                  setCurrentTrackIdx((currentTrackIdx + 1) % PLAYLISTS.length)
                                }
                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-all cursor-pointer"
                                title="Next Track"
                              >
                                <SkipForward size={13} />
                              </button>

                              {/* Scaled Volume Control */}
                              <div className="flex items-center gap-1.5 pl-2.5 border-l border-white/10 ml-1">
                                <button
                                  onClick={() => setIsMuted(!isMuted)}
                                  className="text-white/50 hover:text-white transition-colors cursor-pointer"
                                >
                                  {isMuted || mediaVolume === 0 ? (
                                    <VolumeX size={13} />
                                  ) : (
                                    <Volume2 size={13} className="text-primary" />
                                  )}
                                </button>
                                <input
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={isMuted ? 0 : mediaVolume}
                                  onChange={(e) => {
                                    setMediaVolume(Number(e.target.value));
                                    setIsMuted(false);
                                  }}
                                  className="w-14 h-1 bg-white/20 rounded cursor-pointer accent-primary"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* 5. INFINITE CANVAS TILE REPLICA */}
                  {activeTab === 4 && (
                    <motion.div
                      key="tile-canvas"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col justify-between h-full gap-2"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white/70">
                        <span className="text-[10px] uppercase tracking-wider text-pink-400 font-black">
                          Pan & Zoom Coordinate Plane (X: 240, Y: -120)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setCanvasZoom(Math.max(50, canvasZoom - 10))}
                            className="px-2 py-0.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs cursor-pointer text-white/80"
                          >
                            -
                          </button>
                          <span className="text-[10px] font-mono w-10 text-center text-white/60">
                            {canvasZoom}%
                          </span>
                          <button
                            onClick={() => setCanvasZoom(Math.min(150, canvasZoom + 10))}
                            className="px-2 py-0.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs cursor-pointer text-white/80"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Mini Cockpit Grid */}
                      <div className="h-60 bg-black/70 border border-white/10 rounded-2xl relative overflow-hidden flex items-center justify-center p-4">
                        <div
                          className="grid grid-cols-2 gap-3 w-full h-full transition-transform duration-300"
                          style={{ transform: `scale(${canvasZoom / 100})` }}
                        >
                          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-amber-400">
                              <span className="text-[9px] font-black uppercase">Focus Timer</span>
                              <Flame size={12} />
                            </div>
                            <div className="text-lg font-black text-white font-mono text-center">25:00</div>
                          </div>

                          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-emerald-400">
                              <span className="text-[9px] font-black uppercase">Todo Matrix</span>
                              <LayoutGrid size={12} />
                            </div>
                            <div className="text-[9px] text-white/70 font-semibold truncate">3 tasks active</div>
                          </div>

                          <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-3 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-purple-400">
                              <span className="text-[9px] font-black uppercase">AI Assistant</span>
                              <Bot size={12} />
                            </div>
                            <div className="text-[9px] text-purple-200 italic truncate font-medium">Ready for commands</div>
                          </div>

                          <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-3 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-cyan-400">
                              <span className="text-[9px] font-black uppercase">Ambient Player</span>
                              <Music size={12} />
                            </div>
                            <div className="text-[9px] text-cyan-200 font-bold truncate">Brainwash Lofi</div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
