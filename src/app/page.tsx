"use client";

import React, { useState, useRef, useEffect } from "react";
import { SettingsDrawer } from "@/components/settings-drawer";
import { InfiniteCanvas, InfiniteCanvasRef } from "@/components/infinite-canvas";
import { FloatingChatInput } from "@/components/floating-chat-input";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";
import { 
  Flame, Sparkles, Loader2, KeyRound, Mail, Eye, EyeOff, Bot, 
  ArrowRight, LayoutGrid, Music, X, User as UserIcon, Hash, RotateCcw, Play
} from "lucide-react";
import { MotionBackground } from "@/components/landing/motion-background";
import { WidgetSlideshow } from "@/components/landing/widget-slideshow";
import { LandingFooter, GitHubIcon } from "@/components/landing/landing-footer";

const GITHUB_REPO_URL = "https://github.com/neerajkumar-rs/decs_do";

export default function Home() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const canvasRef = useRef<InfiniteCanvasRef>(null);

  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isSettingUpInvite, setIsSettingUpInvite] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Landing Promo Video Modal State
  const [showPromoModal, setShowPromoModal] = useState(false);

  // Auth Form State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot" | "reset" | "setup_invite" | "otp_request" | "otp_verify">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // OTP-specific state (Supabase standard 6-digit email OTP)
  const [otpEmail, setOtpEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const handleToggleDrawer = () => setIsDrawerOpen(prev => !prev);
    const handleOpenAuth = (e?: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent?.detail?.mode) setAuthMode(customEvent.detail.mode);
      else setAuthMode("register");
      setShowAuthModal(true);
    };
    const handleExitDemo = () => {
      window.dispatchEvent(new CustomEvent("decdo-demo-mode-changed", { detail: false }));
      setIsDemoMode(false);
    };
    window.addEventListener("decdo-toggle-settings-drawer", handleToggleDrawer);
    window.addEventListener("decdo-open-auth", handleOpenAuth);
    window.addEventListener("decdo-exit-demo", handleExitDemo);
    return () => {
      window.removeEventListener("decdo-toggle-settings-drawer", handleToggleDrawer);
      window.removeEventListener("decdo-open-auth", handleOpenAuth);
      window.removeEventListener("decdo-exit-demo", handleExitDemo);
    };
  }, []);

  useEffect(() => {
    if (!showPromoModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPromoModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPromoModal]);

  const resetFormState = () => {
    setEmail("");
    setPassword("");
    setDisplayName("");
    setErrorMsg("");
    setSuccessMsg("");
    setShowPassword(false);
    setOtp(["", "", "", "", "", ""]);
    setOtpEmail("");
  };

  // Resend cooldown countdown
  useEffect(() => {
    if (otpResendCooldown <= 0) return;
    const timer = setTimeout(() => setOtpResendCooldown(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpResendCooldown]);

  const handleOtpInput = (index: number, value: string) => {
    // Allow only digits
    const digit = value.replace(/\D/g, "").slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    // Auto-focus next box
    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    for (let i = 0; i < 6; i++) newOtp[i] = pasted[i] ?? "";
    setOtp(newOtp);
    // Focus last filled box
    const lastIndex = Math.min(pasted.length, 5);
    otpInputRefs.current[lastIndex]?.focus();
  };

  useEffect(() => {
    // Check URL hash and query params for auth redirects, verification, or errors
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const isInvite = hash.includes("type=invite");
    const isRecovery = hash.includes("type=recovery");
    const isSignupConfirm = hash.includes("type=signup");
    // Use a ref so the auth listener closure can see updates after setup completes
    const inviteActiveRef = { current: isInvite };

    // Gracefully catch auth errors in URL (e.g. expired confirmation links or invalid tokens)
    let errorTimer: ReturnType<typeof setTimeout> | null = null;
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = hash.startsWith("#") ? new URLSearchParams(hash.substring(1)) : null;
      const urlError = searchParams.get("error_description") || hashParams?.get("error_description") || searchParams.get("error") || hashParams?.get("error_code");

      if (urlError) {
        window.history.replaceState(null, "", window.location.pathname);
        const friendlyMsg = decodeURIComponent(urlError.replace(/\+/g, " "));
        errorTimer = setTimeout(() => {
          setErrorMsg(
            friendlyMsg.toLowerCase().includes("expired")
              ? "Your email verification or reset link has expired. Please sign in or request a new one."
              : friendlyMsg
          );
          setShowAuthModal(true);
        }, 0);
      }
    }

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

    if (!isSupabaseConfigured) {
      const doneTimer = setTimeout(() => setLoading(false), 0);
      return () => {
        if (errorTimer) clearTimeout(errorTimer);
        clearTimeout(doneTimer);
      };
    }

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
          // If returning from an email verification link, clean up hash tokens from the URL bar
          if (typeof window !== "undefined" && (isSignupConfirm || hash.includes("access_token="))) {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }
      }
      // Only show the loading spinner when there is an active session
      // (so unauthenticated visitors go straight to the landing page)
      setLoading(false);
    // If there is no invite/recovery hash and localStorage has no supabase token,
    // skip the spinner immediately so new visitors never see "Initializing Workspace".
    // The getSession promise above still resolves and will set loading=false anyway.
    }).catch(() => setLoading(false));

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
          if (typeof window !== "undefined" && window.location.hash.includes("access_token=")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }
      }
    });

    return () => {
      if (errorTimer) clearTimeout(errorTimer);
      subscription.unsubscribe();
    };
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
            emailRedirectTo: `${window.location.origin}/auth/callback`,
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
          redirectTo: `${window.location.origin}/auth/callback`,
        });

        if (error) throw error;

        setSuccessMsg("If your email is registered, you'll receive a password reset link shortly. Check your inbox (or spam).");
        // Auto-close modal after 3 seconds
        setTimeout(() => {
          setShowAuthModal(false);
          resetFormState();
          setAuthMode("login");
        }, 3000);
      } else if (authMode === "otp_request") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: { shouldCreateUser: false },
        });

        if (error) throw error;

        setOtpEmail(cleanEmail);
        setSuccessMsg("Code sent! Check your inbox for the 6-digit code.");
        setTimeout(() => {
          setSuccessMsg("");
          setAuthMode("otp_verify");
          setOtpResendCooldown(60);
          setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
        }, 1200);
      } else if (authMode === "otp_verify") {
        const token = otp.join("");
        if (token.length < 6) {
          setErrorMsg("Please enter all 6 digits of the code.");
          setAuthLoading(false);
          return;
        }

        const { error } = await supabase.auth.verifyOtp({
          email: otpEmail,
          token,
          type: "email",
        });

        if (error) throw error;
        setShowAuthModal(false);
        resetFormState();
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

        // Clear hash from url so refresh does not re-trigger reset
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", window.location.pathname);
        }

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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred connecting to Supabase.";
      setErrorMsg(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const renderAuthModal = (zIndexClass = "z-50") => {
    if (!showAuthModal) return null;
    return (
      <div className={`fixed inset-0 ${zIndexClass} flex items-center justify-center px-4 bg-black/40 backdrop-blur-md`}>
        <div className="bg-[#0b2b2f] border border-white/10 shadow-2xl p-8 rounded-3xl w-full max-w-md flex flex-col gap-6 relative animate-scale-up">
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
              {authMode === "otp_request" && "Email Sign In"}
              {authMode === "otp_verify" && "Enter Your Code"}
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-white/40 font-semibold">
              {authMode === "forgot" ? (
                <button
                  type="button"
                  onClick={() => { setAuthMode("login"); resetFormState(); }}
                  className="text-primary hover:underline cursor-pointer font-bold"
                >
                  Back to Sign In
                </button>
              ) : authMode === "reset" ? (
                <span>Provide your new credentials.</span>
              ) : authMode === "setup_invite" ? (
                <span>Set up your profile name and password to get started.</span>
              ) : authMode === "otp_request" ? (
                <button
                  type="button"
                  onClick={() => { setAuthMode("login"); resetFormState(); }}
                  className="text-primary hover:underline cursor-pointer font-bold"
                >
                  Back to Sign In
                </button>
              ) : authMode === "otp_verify" ? (
                <span>Code sent to <strong className="text-white/60">{otpEmail}</strong></span>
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

            {authMode !== "reset" && authMode !== "setup_invite" && authMode !== "otp_verify" && (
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

            {authMode === "otp_verify" && (
              <div className="flex flex-col items-center gap-5 py-2">
                <div className="flex items-center gap-2 text-[10px] font-black text-white/40 uppercase tracking-widest">
                  <Hash size={11} />
                  <span>Enter 6-Digit Code</span>
                </div>
                <div className="flex gap-2.5">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => { otpInputRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpInput(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      onPaste={i === 0 ? handleOtpPaste : undefined}
                      className="w-11 h-13 text-center text-xl font-black bg-black/30 border-2 border-white/10 rounded-xl outline-none focus:border-primary text-primary transition-all caret-transparent"
                      style={{ height: "52px" }}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-white/40 font-semibold">
                  {otpResendCooldown > 0 ? (
                    <span>Resend code in <strong className="text-white/60">{otpResendCooldown}s</strong></span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        setErrorMsg("");
                        try {
                          const { error } = await supabase.auth.signInWithOtp({
                            email: otpEmail,
                            options: { shouldCreateUser: false },
                          });
                          if (error) { setErrorMsg(error.message); return; }
                          setOtpResendCooldown(60);
                          setSuccessMsg("New code sent!");
                          setTimeout(() => setSuccessMsg(""), 2500);
                        } catch (err: unknown) {
                          setErrorMsg(err instanceof Error ? err.message : "Failed to resend code.");
                        }
                      }}
                      className="flex items-center gap-1.5 text-primary hover:underline cursor-pointer font-bold"
                    >
                      <RotateCcw size={10} />
                      Resend Code
                    </button>
                  )}
                </div>
              </div>
            )}

            {authMode !== "forgot" && authMode !== "otp_request" && authMode !== "otp_verify" && (
              <div className="flex flex-col gap-1.5 animate-fade-in">
                <div className="flex justify-between items-center pl-1 pr-1">
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                    {authMode === "setup_invite" ? "Choose Password" : authMode === "reset" ? "New Password" : "Password"}
                  </label>
                  {authMode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setAuthMode("forgot"); resetFormState(); }}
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

            {authMode === "login" && (
              <button
                type="button"
                onClick={() => { setAuthMode("otp_request"); resetFormState(); }}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-white/5 border border-white/10 hover:border-primary/30 hover:bg-primary/5 text-[11px] font-bold text-white/50 hover:text-primary uppercase tracking-widest rounded-xl transition-all cursor-pointer"
              >
                <Hash size={11} />
                Sign In With Email Code
              </button>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest rounded-xl hover:bg-primary/95 transition-colors shadow-lg shadow-primary/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
                  {authMode === "otp_request" && "Send Code"}
                  {authMode === "otp_verify" && "Verify & Sign In"}
                </span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  };

  // 1. Loading State — only shown when a user session exists (i.e. a logged-in user
  //    is navigating to their workspace). New unauthenticated visitors will have
  //    loading resolve to false almost instantly, skipping this entirely.
  if (loading) {
    return (
      <div className="flex h-screen w-screen bg-[#082326] items-center justify-center text-white relative overflow-hidden canvas-bg">
        <div className="flex flex-col items-center gap-3.5 z-10">
          <Loader2 size={38} className="text-primary animate-spin" />
          <span className="text-xs font-black uppercase tracking-widest text-white/55">Launching Your Workspace...</span>
        </div>
      </div>
    );
  }

  // 2. Auth Gate / Professional Landing Page
  if (!user && isDemoMode) {
    // DEMO MODE: InfiniteCanvas renders its own DEMO watermark internally via isDemo prop.
    // SettingsDrawer skips auth so no user data leaks in.
    return (
      <div className="flex h-screen w-screen bg-background text-white overflow-hidden font-sans theme-transition relative">
        {/* Workspace with isDemo isolation */}
        <SettingsDrawer isOpen={isDrawerOpen} onToggle={toggleDrawer} isDemo={true} />
        <main className="flex-1 flex flex-col h-full overflow-hidden bg-background theme-transition relative z-10">
          <InfiniteCanvas ref={canvasRef} isDemo={true} />
        </main>
        <FloatingChatInput
          onSendCommand={handleSendCommand}
          onStartTyping={() => canvasRef.current?.focusChatWidget()}
        />

        {/* Auth Modal (sign-up prompt from demo) */}
        {renderAuthModal("z-[300]")}
      </div>
    );
  }


  if (!user || isResettingPassword || isSettingUpInvite) {
    return (
      <div className="min-h-screen w-screen bg-[#082326] text-white relative overflow-x-hidden font-sans canvas-bg flex flex-col justify-between">
        {/* Animated Motion Graphic Background & Interactive Spotlight */}
        <MotionBackground />

        {/* 1. Header Navigation */}
        <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10 relative">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/5">
              <Bot size={18} className="animate-pulse" />
            </div>
            <span className="text-lg font-black tracking-tight uppercase">DECS.DO</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-primary/40 text-xs font-bold text-white/80 hover:text-primary transition-all cursor-pointer"
              title="View DECS.DO on GitHub"
            >
              <GitHubIcon size={14} />
              <span className="hidden sm:inline">GitHub</span>
            </a>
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
        <main className="w-full max-w-7xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center items-center text-center z-10 relative">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-primary/40 rounded-full text-[10px] font-black uppercase tracking-widest text-primary/90 mb-6 animate-fade-in transition-all"
          >
            <Sparkles size={11} />
            <span>Open Source AI Workspace • MIT</span>
            <GitHubIcon size={11} className="text-white/70" />
          </a>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white uppercase max-w-3xl leading-tight bg-gradient-to-b from-white via-white to-white/70 bg-clip-text text-transparent">
            The Intelligent Canvas for Focused Minds
          </h1>
          
          <p className="text-sm md:text-base text-white/50 max-w-xl mt-6 leading-relaxed">
            A secure, zoomable cockpit combining automated AI orchestration, reactive Pomodoro timers, dynamic todo boards, and ambient soundscapes. Keep your focus locked.
          </p>

          <div className="flex flex-wrap justify-center gap-3.5 sm:gap-4 mt-10">
            <button 
              onClick={() => {
                setAuthMode("login");
                setShowAuthModal(true);
                setErrorMsg("");
              }}
              className="px-7 py-3.5 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-primary/15 flex items-center gap-2 cursor-pointer group"
            >
              <span>Launch Workspace</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent("decdo-demo-mode-changed", { detail: true }));
                setIsDemoMode(true);
              }}
              className="px-7 py-3.5 bg-white/10 hover:bg-white/15 border border-white/20 hover:border-amber-400/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer group text-amber-300 hover:text-amber-200"
            >
              <Sparkles size={13} className="group-hover:animate-pulse" />
              <span>Try Live Demo</span>
            </button>

            <button
              onClick={() => setShowPromoModal(true)}
              className="px-7 py-3.5 bg-white/5 hover:bg-primary/15 border border-white/15 hover:border-primary/50 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer group text-white hover:text-primary"
            >
              <Play size={13} className="fill-current group-hover:scale-110 transition-transform" />
              <span>Watch Demo</span>
            </button>
            
            <a 
              href="#showcase" 
              className="px-7 py-3.5 bg-white/5 border border-white/10 hover:border-white/20 text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center cursor-pointer"
            >
              Explore Widgets
            </a>
          </div>
        </main>

        {/* 3. Interactive Widget Showcase Slideshow */}
        <div id="showcase" className="z-10 relative">
          <WidgetSlideshow />
        </div>

        {/* 4. Features Section */}
        <section id="features" className="w-full max-w-7xl mx-auto px-6 py-20 z-10 relative border-t border-white/5">
          <div className="text-center mb-16">
            <h2 className="text-2xl font-black uppercase tracking-widest text-white/90">Engineered for Deep Flow</h2>
            <p className="text-xs text-white/40 uppercase tracking-widest mt-1">A curated collection of modular productivity tooling</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="bg-white/5 border border-white/5 p-6 rounded-2xl flex flex-col gap-3 hover:border-white/10 hover:bg-white/10 transition-all duration-300">
              <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-2">
                <LayoutGrid size={18} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Infinite Canvas</h3>
              <p className="text-[11px] text-white/40 leading-relaxed font-semibold">
                An open dashboard to drag, pan, zoom, and organize modular widgets according to your personal workspace preferences.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white/5 border border-white/5 p-6 rounded-2xl flex flex-col gap-3 hover:border-white/10 hover:bg-white/10 transition-all duration-300">
              <div className="h-10 w-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mb-2">
                <Flame size={18} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Reactive Timer</h3>
              <p className="text-[11px] text-white/40 leading-relaxed font-semibold">
                A dynamic Pomodoro focus module tied directly to your active tasks, recording completed minutes and building daily streaks.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white/5 border border-white/5 p-6 rounded-2xl flex flex-col gap-3 hover:border-white/10 hover:bg-white/10 transition-all duration-300">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 mb-2">
                <Bot size={18} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">AI Workspace Agent</h3>
              <p className="text-[11px] text-white/40 leading-relaxed font-semibold">
                An embedded assistant that accepts natural commands to organize lists, resize widgets, and coordinate your focus timers.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-white/5 border border-white/5 p-6 rounded-2xl flex flex-col gap-3 hover:border-white/10 hover:bg-white/10 transition-all duration-300">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 mb-2">
                <Music size={18} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Ambient Player</h3>
              <p className="text-[11px] text-white/40 leading-relaxed font-semibold">
                Integrated sound streams providing rich, high-quality audio channels including lofi beats, cafe atmosphere, and white noise.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Modern Footer */}
        <LandingFooter />

        {/* Promo Video Modal */}
        {showPromoModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75 backdrop-blur-md"
            onClick={() => setShowPromoModal(false)}
          >
            <div
              className="bg-[#0b2b2f] border border-white/15 shadow-2xl p-4 sm:p-6 rounded-3xl w-full max-w-4xl flex flex-col gap-4 relative animate-scale-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                    <Play size={14} className="fill-current" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase tracking-wider text-white">DECS.DO Product Tour</h2>
                    <p className="text-[11px] text-white/45 font-medium">Infinite canvas, AI orchestrator, Pomodoro engine & ambient player</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPromoModal(false)}
                  className="h-8 w-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors border border-white/10"
                  title="Close video (Esc)"
                  aria-label="Close promo video"
                >
                  <X size={14} className="text-white/80" />
                </button>
              </div>
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black shadow-2xl">
                <video
                  src="/promo.mp4"
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[75vh] object-contain"
                />
              </div>
            </div>
          </div>
        )}

        {/* 6. Authentication Overlay Modal */}
        {renderAuthModal("z-50")}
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
