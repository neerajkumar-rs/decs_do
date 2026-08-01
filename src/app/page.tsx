"use client";

import React, { useState, useRef, useEffect } from "react";
import { SettingsDrawer } from "@/components/settings-drawer";
import { InfiniteCanvas, InfiniteCanvasRef } from "@/components/infinite-canvas";
import { FloatingChatInput } from "@/components/floating-chat-input";
import { supabase } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";
import { 
  Flame, Sparkles, Loader2, KeyRound, Mail, Eye, EyeOff, Bot, 
  ArrowRight, LayoutGrid, Music, X, User as UserIcon, CheckCircle2, Headphones, ChevronDown, ChevronUp, Check
} from "lucide-react";
import { CanvasTile } from "@/components/canvas-tile";
import Image from "next/image";
const MOCK_POMO_STATE = {
  timeRemaining: 25 * 60 - 300,
  isRunning: true,
  mode: "focus" as const,
  totalDuration: 25 * 60,
  focusDuration: 25 * 60,
  breakDuration: 5 * 60,
  currentCycle: 1,
  longBreakDuration: 15 * 60,
  longBreakInterval: 4,
  completedCycles: 0,
  autoStartBreaks: false,
  autoStartFocus: false,
};

const MOCK_TODO_TASKS = [
  { id: "1", text: "Design landing page layout", done: true, completed: true, urgent: true, important: true, createdAt: 0, pinned: true },
  { id: "2", text: "Integrate Supabase auth", done: false, completed: false, urgent: true, important: true, createdAt: 0, pinned: false },
  { id: "3", text: "Write copy for features", done: false, completed: false, urgent: false, important: true, createdAt: 0, pinned: false }
];

const MOCK_CHAT_MESSAGES = [
  { id: "1", role: "user" as const, sender: "user" as const, content: "Start a 45 min focus block for coding", text: "Start a 45 min focus block for coding", timestamp: new Date() },
  { id: "2", role: "agent" as const, sender: "ai" as const, content: "Done! Timer set to 45:00 and Spotify started. 🚀", text: "Done! Timer set to 45:00 and Spotify started. 🚀", timestamp: new Date() }
];

const UI_SLIDES = [
  {
    title: "Focus Timer",
    description: "Reactive Pomodoro tied to tasks",
    icon: Flame,
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
    component: (
      <div className="w-full h-full flex items-center justify-center pointer-events-none">
        <div className="relative flex-shrink-0 transform scale-[0.8] md:scale-110" style={{ width: 320, height: 360 }}>
           <CanvasTile
             id="mock-pomo"
             type="pomodoro"
             title="Focus Timer"
             x={0} y={0} width={320} height={360} zoom={1} isFocused={true}
             onMove={()=>{}} onResize={()=>{}}
             pomodoroState={MOCK_POMO_STATE}
           />
        </div>
      </div>
    )
  },
  {
    title: "Todo Matrix",
    description: "Drag-and-drop task organization",
    icon: LayoutGrid,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    component: (
      <div className="w-full h-full flex items-center justify-center pointer-events-none">
        <div className="relative flex-shrink-0 transform scale-[0.6] md:scale-[0.9]" style={{ width: 480, height: 360 }}>
           <CanvasTile
             id="mock-todo"
             type="todo"
             title="Todo Matrix"
             x={0} y={0} width={480} height={360} zoom={1} isFocused={true}
             onMove={()=>{}} onResize={()=>{}}
             todoTasks={MOCK_TODO_TASKS}
           />
        </div>
      </div>
    )
  },
  {
    title: "Workspace Agent",
    description: "AI-driven natural commands",
    icon: Bot,
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    component: (
      <div className="w-full h-full flex items-center justify-center pointer-events-none">
        <div className="relative flex-shrink-0 transform scale-[0.7] md:scale-[1.05]" style={{ width: 380, height: 360 }}>
           <CanvasTile
             id="mock-chat"
             type="agent-chat"
             title="Workspace Agent"
             x={0} y={0} width={380} height={360} zoom={1} isFocused={true}
             onMove={()=>{}} onResize={()=>{}}
             chatMessages={MOCK_CHAT_MESSAGES}
           />
        </div>
      </div>
    )
  },
  {
    title: "Ambient Player",
    description: "High-quality focus soundscapes",
    icon: Headphones,
    color: "text-green-500",
    bg: "bg-green-500/10",
    border: "border-green-500/20",
    component: (
      <div className="w-full h-full flex items-center justify-center pointer-events-none">
        <div className="relative flex-shrink-0 transform scale-[0.7] md:scale-[1.05]" style={{ width: 380, height: 360 }}>
           <CanvasTile
             id="mock-media"
             type="media"
             title="Ambient Player"
             x={0} y={0} width={380} height={360} zoom={1} isFocused={true}
             onMove={()=>{}} onResize={()=>{}}
           />
        </div>
      </div>
    )
  }
];

export default function Home() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const canvasRef = useRef<InfiniteCanvasRef>(null);

  // Landing Page State
  const [activeSlide, setActiveSlide] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const handleToggleDrawer = () => setIsDrawerOpen(prev => !prev);
    window.addEventListener("decdo-toggle-settings-drawer", handleToggleDrawer);
    return () => window.removeEventListener("decdo-toggle-settings-drawer", handleToggleDrawer);
  }, []);

  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isSettingUpInvite, setIsSettingUpInvite] = useState(false);
  
  useEffect(() => {
    // Auto-rotate slides every 5 seconds if not authenticated
    if (!user) {
      const interval = setInterval(() => {
        setActiveSlide(prev => (prev + 1) % UI_SLIDES.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [user]);
  
  // Auth Form State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot" | "reset" | "setup_invite">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const resetFormState = () => {
    setEmail("");
    setPassword("");
    setDisplayName("");
    setErrorMsg("");
    setSuccessMsg("");
    setShowPassword(false);
  };

  useEffect(() => {
    // Check URL hash for invitation or recovery indicators
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const isInvite = hash.includes("type=invite");
    const isRecovery = hash.includes("type=recovery");
    // Use a ref so the auth listener closure can see updates after setup completes
    const inviteActiveRef = { current: isInvite };

    const ensureUserProfile = async (activeUser: User) => {
      try {
        await supabase
          .from("user_profiles")
          .upsert({
            id: activeUser.id,
            email: activeUser.email,
            display_name: activeUser.user_metadata?.display_name || "",
            updated_at: new Date().toISOString()
          }, { onConflict: "id", ignoreDuplicates: true });
      } catch (e) {
        console.warn("Failed to ensure user profile:", e);
      }
    };

    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isInvite && session?.user) {
        setIsSettingUpInvite(true);
        setAuthMode("setup_invite");
        setShowAuthModal(true);
      } else if (isRecovery && session?.user) {
        setIsResettingPassword(true);
        setAuthMode("reset");
        setShowAuthModal(true);
      } else {
        setUser(session?.user ?? null);
        if (session?.user) {
          ensureUserProfile(session.user);
        }
      }
      setLoading(false);
    });

    // Listen for auth state transitions
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsResettingPassword(true);
        setAuthMode("reset");
        setShowAuthModal(true);
      } else if (inviteActiveRef.current && session?.user) {
        // Only trigger invite setup once — clear the ref so subsequent auth
        // events from updateUser() don't re-trigger the invite form
        inviteActiveRef.current = false;
        setIsSettingUpInvite(true);
        setAuthMode("setup_invite");
        setShowAuthModal(true);
      } else {
        setUser(session?.user ?? null);
        // Only create/sync profile on actual sign-in, not on token refresh etc.
        if (event === "SIGNED_IN" && session?.user) {
          ensureUserProfile(session.user);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const handleSendCommand = (message: string) => {
    canvasRef.current?.handleAgentCommand(message);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setAuthLoading(true);

    // Friendly check for unconfigured local variables
    const supabaseUrlVal = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKeyVal = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const isPlaceholderUrl = supabaseUrlVal === "https://placeholder-url.supabase.co" || !supabaseUrlVal;
    const isPlaceholderKey = supabaseKeyVal === "placeholder-anon-key" || !supabaseKeyVal;

    if (isPlaceholderUrl || isPlaceholderKey) {
      setErrorMsg("Supabase credentials are not configured. Please create a .env.local file in the project root and add your real NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY variables.");
      setAuthLoading(false);
      return;
    }

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (authMode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        setShowAuthModal(false);
      } else if (authMode === "register") {
        if (!displayName.trim()) {
          setErrorMsg("Please enter your display name.");
          setAuthLoading(false);
          return;
        }

        const { error } = await supabase.auth.signUp({ 
          email: cleanEmail, 
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              display_name: displayName.trim()
            }
          }
        });

        // Supabase returns a specific error when the email is already registered
        if (error) {
          if (error.message.toLowerCase().includes("already registered") || 
              error.message.toLowerCase().includes("already been registered") ||
              error.message.toLowerCase().includes("user already exists")) {
            setErrorMsg("This email is already registered. Please sign in instead.");
          } else {
            throw error;
          }
          setAuthLoading(false);
          return;
        }

        setSuccessMsg("Verification email sent! Check your inbox (or spam folder) to confirm your account.");
        setTimeout(() => {
          setAuthMode("login");
          resetFormState();
        }, 3000);
      } else if (authMode === "forgot") {
        // Always send the reset email (don't reveal if email is registered — security)
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: window.location.origin,
        });

        if (error) throw error;

        setSuccessMsg("If your email is registered, you'll receive a password reset link shortly. Check your inbox (or spam).");
        // Auto-close modal after 3 seconds
        setTimeout(() => {
          setShowAuthModal(false);
          resetFormState();
          setAuthMode("login");
        }, 3000);
      } else if (authMode === "reset") {
        if (password.length < 6) {
          setErrorMsg("Password must be at least 6 characters long.");
          setAuthLoading(false);
          return;
        }

        const { error } = await supabase.auth.updateUser({
          password: password,
        });

        if (error) throw error;

        setSuccessMsg("Password updated! Signing you out so you can log in with your new password...");
        setTimeout(async () => {
          await supabase.auth.signOut();
          setIsResettingPassword(false);
          setAuthMode("login");
          resetFormState();
          setShowAuthModal(false);
        }, 2000);
      } else if (authMode === "setup_invite") {
        if (!displayName.trim()) {
          setErrorMsg("Please enter your display name.");
          setAuthLoading(false);
          return;
        }

        if (password.length < 6) {
          setErrorMsg("Password must be at least 6 characters long.");
          setAuthLoading(false);
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        const activeUser = session?.user;

        if (!activeUser) {
          setErrorMsg("No active session found. Please try clicking the link in your invitation email again.");
          setAuthLoading(false);
          return;
        }

        // 1. Update user password and metadata
        const { error: authError } = await supabase.auth.updateUser({
          password: password,
          data: {
            display_name: displayName.trim()
          }
        });

        if (authError) throw authError;

        // 2. Upsert profile information
        const { error: profileError } = await supabase
          .from("user_profiles")
          .upsert({
            id: activeUser.id,
            email: activeUser.email,
            display_name: displayName.trim(),
            updated_at: new Date().toISOString()
          });

        if (profileError) {
          console.error("Failed to create user profile:", profileError);
        }

        // 3. Clear url hash to prevent re-triggering setup on refresh
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", window.location.pathname);
        }

        setSuccessMsg("Account setup complete! Welcome to DECS.DO 🎉");
        // Don't manually set user — onAuthStateChange will fire from updateUser()
        // and set the user cleanly. Just clear invite flags and close.
        setTimeout(() => {
          setIsSettingUpInvite(false);
          resetFormState();
          setShowAuthModal(false);
        }, 1500);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred connecting to Supabase.");
    } finally {
      setAuthLoading(false);
    }
  };

  // 1. Loading State
  if (loading) {
    return (
      <div className="flex h-screen w-screen bg-background items-center justify-center text-white relative overflow-hidden canvas-bg">
        <div className="flex flex-col items-center gap-3.5 z-10">
          <Loader2 size={38} className="text-primary animate-spin" />
          <span className="text-xs font-black uppercase tracking-widest text-white/55">Initializing Workspace...</span>
        </div>
      </div>
    );
  }

  // 2. Auth Gate / Professional Landing Page
  if (!user || isResettingPassword || isSettingUpInvite) {
    return (
      <div className="min-h-screen w-screen bg-background text-white relative overflow-x-hidden font-sans canvas-bg flex flex-col justify-between">
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:35px_35px] pointer-events-none" />
        
        {/* Accent Glow Spots */}
        <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/3 translate-x-1/2 translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[140px] pointer-events-none" />

        {/* 1. Header Navigation */}
        <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10 relative">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/5 overflow-hidden">
              <Image src="/logo-prod.png" alt="DECS.DO" width={18} height={18} className="animate-pulse" />
            </div>
            <span className="text-lg font-black tracking-tight uppercase">DECS.DO</span>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                setAuthMode("login");
                setShowAuthModal(true);
                setErrorMsg("");
              }}
              className="text-xs font-bold hover:text-primary transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button 
              onClick={() => {
                setAuthMode("register");
                setShowAuthModal(true);
                setErrorMsg("");
              }}
              className="px-4 py-2 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-primary/10 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </header>

        {/* 2. Hero Section */}
        <main className="w-full max-w-7xl mx-auto px-6 py-12 flex flex-col justify-center items-center text-center z-10 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-primary/80 mb-6 animate-fade-in">
            <Sparkles size={11} /> Next-Gen AI Workspace
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tight text-white uppercase max-w-4xl leading-[1.1] bg-gradient-to-b from-white via-white to-white/70 bg-clip-text text-transparent">
            The Intelligent Canvas for Focused Minds
          </h1>
          
          <p className="text-sm md:text-lg text-white/50 max-w-2xl mt-6 leading-relaxed font-semibold">
            A secure, zoomable cockpit combining automated AI orchestration, reactive Pomodoro timers, dynamic todo boards, and ambient soundscapes. Keep your focus locked.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-10">
            <button 
              onClick={() => {
                setAuthMode("login");
                setShowAuthModal(true);
                setErrorMsg("");
              }}
              className="px-8 py-4 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-black uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer group hover:-translate-y-0.5"
            >
              <span>Launch Workspace</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            
            <a 
              href="#features" 
              className="px-8 py-4 bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 text-sm font-black uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center cursor-pointer hover:-translate-y-0.5"
            >
              Explore Features
            </a>
          </div>

          {/* Interactive Workspace Mockup Layout with Visual Showcase */}
          <div className="mt-20 w-full max-w-5xl rounded-3xl border border-white/10 bg-black/45 backdrop-blur-xl p-5 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col gap-6">
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
            
            {/* Mockup Header browser controls */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4 px-2 relative z-10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500/50" />
                <span className="w-3 h-3 rounded-full bg-yellow-500/50" />
                <span className="w-3 h-3 rounded-full bg-green-500/50" />
              </div>
              <span className="text-[10px] font-black text-white/20 uppercase tracking-widest bg-white/5 px-4 py-1.5 rounded-full">decs.do/workspace</span>
              <div className="w-5 h-5 bg-white/5 rounded-full" />
            </div>

            {/* Visual Showcase Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch text-left relative z-10">
              
              {/* Left Panel - Selectors */}
              <div className="md:col-span-5 flex flex-col gap-3">
                {UI_SLIDES.map((slide, idx) => {
                  const Icon = slide.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveSlide(idx)}
                      className={`text-left p-4 rounded-2xl border transition-all duration-300 group ${
                        activeSlide === idx 
                          ? "bg-white/10 border-white/20 shadow-lg scale-[1.02]" 
                          : "bg-transparent border-transparent hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-colors ${
                          activeSlide === idx ? slide.bg : "bg-white/5 group-hover:bg-white/10"
                        } ${activeSlide === idx ? slide.border : "border-white/5"}`}>
                          <Icon size={20} className={activeSlide === idx ? slide.color : "text-white/40"} />
                        </div>
                        <div>
                          <h3 className={`text-sm font-black uppercase tracking-wider transition-colors ${activeSlide === idx ? "text-white" : "text-white/60"}`}>
                            {slide.title}
                          </h3>
                          <p className="text-xs text-white/40 font-semibold mt-1">
                            {slide.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Right Panel - Large Visual Component Preview */}
              <div className="md:col-span-7 bg-[#05080c] border border-white/5 rounded-2xl flex flex-col shadow-2xl h-[400px] md:h-[450px] relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.03),transparent_50%)] pointer-events-none" />
                <div className="flex-1 p-2 md:p-6 z-10 relative flex items-center justify-center">
                  <div className="w-full h-full bg-black/40 border border-white/5 rounded-2xl shadow-xl backdrop-blur-sm animate-in fade-in zoom-in-95 duration-500 flex items-center justify-center" key={activeSlide}>
                    {UI_SLIDES[activeSlide].component}
                  </div>
                </div>
              </div>

            </div>

          </div>
        </main>

        {/* 3. Features Section (Bento Grid) */}
        <section id="features" className="w-full max-w-7xl mx-auto px-6 py-32 z-10 relative">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-white/90">Engineered for Flow</h2>
            <p className="text-sm md:text-base text-white/40 font-semibold mt-4 max-w-2xl mx-auto">
              A curated collection of modular productivity tooling designed to keep you locked in and eliminate context switching.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Row 1 */}
            <div className="md:col-span-2 bg-gradient-to-br from-white/10 to-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between hover:border-white/20 transition-all duration-300 relative overflow-hidden group min-h-[300px]">
              <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 rounded-full blur-[80px] pointer-events-none group-hover:bg-primary/30 transition-colors" />
              <div className="h-12 w-12 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary mb-6 z-10">
                <LayoutGrid size={24} />
              </div>
              <div className="z-10">
                <h3 className="text-xl md:text-2xl font-black uppercase tracking-wider text-white mb-3">Infinite Modular Canvas</h3>
                <p className="text-sm text-white/60 leading-relaxed font-semibold max-w-md">
                  An open dashboard to drag, pan, zoom, and organize modular widgets according to your personal workspace preferences. Break free from rigid layouts.
                </p>
              </div>
            </div>

            <div className="md:col-span-1 bg-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between hover:border-white/20 transition-all duration-300 relative overflow-hidden group min-h-[300px]">
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-orange-500/20 rounded-full blur-[60px] pointer-events-none group-hover:bg-orange-500/30 transition-colors" />
              <div className="h-12 w-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-500 mb-6 z-10">
                <Flame size={24} />
              </div>
              <div className="z-10">
                <h3 className="text-xl font-black uppercase tracking-wider text-white mb-3">Reactive Timers</h3>
                <p className="text-sm text-white/60 leading-relaxed font-semibold">
                  Dynamic Pomodoro focus modules tied directly to your active tasks, recording completed minutes and building daily streaks.
                </p>
              </div>
            </div>

            {/* Row 2 */}
            <div className="md:col-span-1 bg-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between hover:border-white/20 transition-all duration-300 relative overflow-hidden group min-h-[300px]">
              <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-purple-500/20 rounded-full blur-[60px] pointer-events-none group-hover:bg-purple-500/30 transition-colors" />
              <div className="h-12 w-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-500 mb-6 z-10">
                <Bot size={24} />
              </div>
              <div className="z-10">
                <h3 className="text-xl font-black uppercase tracking-wider text-white mb-3">AI Agent</h3>
                <p className="text-sm text-white/60 leading-relaxed font-semibold">
                  An embedded assistant that accepts natural commands to organize lists, resize widgets, and coordinate your focus timers.
                </p>
              </div>
            </div>

            <div className="md:col-span-1 bg-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between hover:border-white/20 transition-all duration-300 relative overflow-hidden group min-h-[300px]">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-green-500/10 rounded-full blur-[60px] pointer-events-none group-hover:bg-green-500/20 transition-colors" />
              <div className="h-12 w-12 rounded-2xl bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-500 mb-6 z-10">
                <Music size={24} />
              </div>
              <div className="z-10">
                <h3 className="text-xl font-black uppercase tracking-wider text-white mb-3">Ambient Player</h3>
                <p className="text-sm text-white/60 leading-relaxed font-semibold">
                  Integrated sound streams providing rich audio channels including lofi beats, cafe atmosphere, and white noise.
                </p>
              </div>
            </div>

            <div className="md:col-span-1 bg-gradient-to-br from-white/10 to-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between hover:border-white/20 transition-all duration-300 relative overflow-hidden group min-h-[300px]">
               <div className="absolute -right-10 top-0 w-40 h-40 bg-blue-500/20 rounded-full blur-[60px] pointer-events-none group-hover:bg-blue-500/30 transition-colors" />
              <div className="h-12 w-12 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-500 mb-6 z-10">
                <EyeOff size={24} />
              </div>
              <div className="z-10">
                <h3 className="text-xl font-black uppercase tracking-wider text-white mb-3">Opaque & Private</h3>
                <p className="text-sm text-white/60 leading-relaxed font-semibold">
                  Your data stays yours. Designed with strict privacy standards so you can organize your life without surveillance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. How It Works Section */}
        <section className="w-full max-w-7xl mx-auto px-6 py-20 z-10 relative">
          <div className="text-center mb-16">
            <h2 className="text-2xl md:text-4xl font-black uppercase tracking-widest text-white/90">How to enter Flow State</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { num: "01", title: "Build Your Cockpit", desc: "Open the infinite canvas and drag out the tools you need for the day. Close the ones you don't." },
              { num: "02", title: "Set Your Intentions", desc: "Log your active tasks in the Todo Matrix and tell the AI agent what you want to focus on." },
              { num: "03", title: "Lock In", desc: "Start the Pomodoro timer, put on the Lofi ambient stream, and start executing your deep work." }
            ].map((step, i) => (
              <div key={i} className="flex flex-col items-center text-center p-6 relative">
                <div className="text-5xl font-black text-white/5 mb-6">{step.num}</div>
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black mb-6 absolute top-8">
                  {i + 1}
                </div>
                <h3 className="text-lg font-black uppercase tracking-widest text-white mb-3">{step.title}</h3>
                <p className="text-sm text-white/50 font-semibold leading-relaxed max-w-xs">{step.desc}</p>
                {i < 2 && (
                  <ArrowRight size={24} className="hidden md:block absolute -right-4 top-14 text-white/10" />
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 5. FAQ Section */}
        <section className="w-full max-w-3xl mx-auto px-6 py-32 z-10 relative">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-4xl font-black uppercase tracking-widest text-white/90">Frequent Questions</h2>
          </div>
          
          <div className="flex flex-col gap-4">
            {[
              { q: "Is DECS.DO free to use?", a: "Yes, DECS.DO is currently completely free while we are in open beta." },
              { q: "Does it work on mobile?", a: "The infinite canvas is heavily optimized for desktop, but basic functionality is available on mobile/tablets." },
              { q: "Are my tasks private?", a: "Absolutely. All data is secured in our cloud database and we never sell your productivity data." },
              { q: "Can I use my own music?", a: "Currently we provide curated ambient streams built-in, but Spotify/Apple Music integration is on our roadmap." }
            ].map((faq, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden transition-colors hover:bg-white/10">
                <button 
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="text-sm font-black uppercase tracking-wider text-white">{faq.q}</span>
                  <ChevronDown size={18} className={`text-white/40 transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
                </button>
                <div className={`px-6 overflow-hidden transition-all duration-300 ${openFaq === i ? "max-h-40 pb-5 opacity-100" : "max-h-0 opacity-0"}`}>
                  <p className="text-sm text-white/50 font-semibold leading-relaxed">{faq.a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Final CTA */}
        <section className="w-full max-w-5xl mx-auto px-6 py-32 z-10 relative text-center">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-2xl bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
          <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tight text-white mb-8 relative z-10">
            Ready to enter<br />Flow State?
          </h2>
          <button 
            onClick={() => {
              setAuthMode("register");
              setShowAuthModal(true);
              setErrorMsg("");
            }}
            className="px-10 py-5 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-black uppercase tracking-widest rounded-2xl transition-all shadow-[0_0_40px_rgba(var(--primary),0.3)] flex items-center justify-center gap-3 cursor-pointer group mx-auto relative z-10 hover:scale-105"
          >
            <span>Start Building Your Workspace</span>
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </section>

        {/* 7. Footer */}
        <footer className="w-full border-t border-white/10 py-16 z-10 relative bg-black/80">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-center md:text-left">
            <div className="col-span-1 md:col-span-1 flex flex-col gap-4">
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <Image src="/logo-prod.png" alt="DECS.DO" width={24} height={24} />
                <span className="text-lg font-black tracking-tight uppercase text-white">DECS.DO</span>
              </div>
              <p className="text-xs text-white/50 font-semibold leading-relaxed">
                The AI-powered workspace for entering and maintaining flow state.
              </p>
            </div>
            
            <div className="col-span-1 flex flex-col gap-4">
              <h4 className="text-xs font-black text-white/70 uppercase tracking-widest">Connect</h4>
              <div className="flex flex-col gap-2 text-xs font-bold text-white/40 uppercase tracking-widest">
                <a href="#" className="hover:text-white transition-colors">Twitter (X)</a>
                <a href="#" className="hover:text-white transition-colors">Discord</a>
                <a href="#" className="hover:text-white transition-colors">GitHub</a>
                <a href="mailto:connect@decsdo.space" className="hover:text-white transition-colors mt-2 text-primary">connect@decsdo.space</a>
              </div>
            </div>

            <div className="col-span-1 flex flex-col gap-4">
              <h4 className="text-xs font-black text-white/70 uppercase tracking-widest">Legal</h4>
              <div className="flex flex-col gap-2 text-xs font-bold text-white/40 uppercase tracking-widest">
                <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
              </div>
            </div>

            <div className="col-span-1 flex flex-col gap-4">
              <h4 className="text-xs font-black text-white/70 uppercase tracking-widest">Stay Updated</h4>
              <form className="flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
                <input 
                  type="email" 
                  placeholder="hello@example.com"
                  className="w-full bg-black/40 border border-white/10 px-3 py-2.5 rounded-lg text-xs outline-none focus:border-primary/50 text-white placeholder-white/20 font-semibold"
                />
                <button className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-lg border border-white/10 transition-colors cursor-pointer">
                  Join Newsletter
                </button>
              </form>
            </div>
          </div>
          
          <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-[10px] text-white/30 uppercase font-bold tracking-widest text-center md:text-left w-full">
              © {new Date().getFullYear()} DECS.DO. All rights secured via Supabase cloud database.
            </div>
          </div>
        </footer>

        {/* 5. Authentication Overlay Modal */}
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-md">
            {/* Modal Container */}
            <div className="bg-card border border-border shadow-2xl p-8 rounded-3xl w-full max-w-md flex flex-col gap-6 relative animate-scale-up">
              
              {/* Close Button */}
              <button 
                onClick={() => { setShowAuthModal(false); resetFormState(); }}
                className="absolute top-5 right-5 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors border border-white/5"
                title="Close"
              >
                <X size={14} className="text-white/70" />
              </button>

              <div className="flex flex-col gap-1 border-b border-white/5 pb-4 pr-6">
                <h2 className="text-lg font-black uppercase tracking-wider text-white/95">
                  {authMode === "login" && "Sign In"}
                  {authMode === "register" && "Create Account"}
                  {authMode === "forgot" && "Reset Password"}
                  {authMode === "reset" && "Update Password"}
                  {authMode === "setup_invite" && "Complete Account Setup"}
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-white/40 font-semibold">
                  {authMode === "forgot" ? (
                    <button 
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        resetFormState();
                      }}
                      className="text-primary hover:underline cursor-pointer font-bold"
                    >
                      Back to Sign In
                    </button>
                  ) : authMode === "reset" ? (
                    <span>Provide your new credentials.</span>
                  ) : authMode === "setup_invite" ? (
                    <span>Set up your profile name and password to get started.</span>
                  ) : (
                    <>
                      <span>{authMode === "login" ? "New user?" : "Have an account?"}</span>
                      <button 
                        type="button"
                        onClick={() => {
                          setAuthMode(authMode === "login" ? "register" : "login");
                          resetFormState();
                        }}
                        className="text-primary hover:underline cursor-pointer font-bold"
                      >
                        {authMode === "login" ? "Register instead" : "Sign in here"}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-xl text-[11px] font-semibold leading-relaxed max-h-24 overflow-y-auto">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="bg-green-500/10 border border-green-500/20 text-green-400 p-3.5 rounded-xl text-[11px] font-semibold leading-relaxed">
                  {successMsg}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
                {/* Full Name field (Register & Setup Invite) */}
                {(authMode === "register" || authMode === "setup_invite") && (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest pl-1">Full Name / Display Name</label>
                    <div className="relative flex items-center">
                      <UserIcon size={13} className="absolute left-3 text-white/30" />
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full bg-black/25 border border-white/10 pl-9 pr-3 py-2.5 rounded-xl text-xs outline-none focus:border-primary/50 text-white placeholder-white/20 transition-all font-semibold"
                      />
                    </div>
                  </div>
                )}

                {/* Email field */}
                {authMode !== "reset" && authMode !== "setup_invite" && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest pl-1">Email Address</label>
                    <div className="relative flex items-center">
                      <Mail size={13} className="absolute left-3 text-white/30" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full bg-black/25 border border-white/10 pl-9 pr-3 py-2.5 rounded-xl text-xs outline-none focus:border-primary/50 text-white placeholder-white/20 transition-all font-semibold"
                      />
                    </div>
                  </div>
                )}

                {/* Password field */}
                {/* Password field — shared across all modes that need it */}
                {authMode !== "forgot" && (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <div className="flex justify-between items-center pl-1 pr-1">
                      <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                        {authMode === "setup_invite" ? "Choose Password" : authMode === "reset" ? "New Password" : "Password"}
                      </label>
                      {authMode === "login" && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode("forgot");
                            resetFormState();
                          }}
                          className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <KeyRound size={13} className="absolute left-3 text-white/30" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-black/25 border border-white/10 pl-9 pr-10 py-2.5 rounded-xl text-xs outline-none focus:border-primary/50 text-white placeholder-white/20 transition-all font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-white/30 hover:text-white/50 cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                )}


                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest rounded-xl hover:bg-primary/95 transition-colors mt-2 shadow-lg shadow-primary/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {authLoading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>
                      {authMode === "login" && "Access Workspace"}
                      {authMode === "register" && "Create Workspace"}
                      {authMode === "forgot" && "Send Reset Link"}
                      {authMode === "reset" && "Update Password"}
                      {authMode === "setup_invite" && "Complete Setup"}
                    </span>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Workspace (Authenticated State)
  return (
    <div className="flex h-screen w-screen bg-background text-white overflow-hidden font-sans theme-transition relative">
      {/* 1. Combined Collapsable Customizer Sidebar (z-40) */}
      <SettingsDrawer isOpen={isDrawerOpen} onToggle={toggleDrawer} />

      {/* 2. Work Area (Infinite Canvas) (z-10) */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-background theme-transition relative z-10">
        <InfiniteCanvas ref={canvasRef} />
      </main>

      {/* 3. Floating AI Chat input box (z-50) */}
      <FloatingChatInput 
        onSendCommand={handleSendCommand} 
        onStartTyping={() => canvasRef.current?.focusChatWidget()}
      />
    </div>
  );
}
