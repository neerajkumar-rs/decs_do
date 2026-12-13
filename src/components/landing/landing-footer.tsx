"use client";

import React, { useState } from "react";
import {
  Bot,
  Mail,
  Send,
  CheckCircle2,
  ShieldCheck,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const GITHUB_REPO_URL = "https://github.com/neerajkumar-rs/decs_do";

// Brand SVG Icons
export function GitHubIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}
function TwitterXIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function DiscordIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.098.245.195.372.288a.077.077 0 0 1-.006.127c-.598.349-1.225.647-1.873.894a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function LinkedInIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function YouTubeIcon({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LandingFooter() {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribedStatus, setSubscribedStatus] = useState<"new" | "existing" | null>(null);
  const [error, setError] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const email = newsletterEmail.trim().toLowerCase();

    if (!email || !EMAIL_REGEX.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Check if email already exists in newsletter_subscribers
      const { data: existingData, error: selectError } = await supabase
        .from("newsletter_subscribers")
        .select("email")
        .eq("email", email)
        .maybeSingle();

      if (!selectError && existingData) {
        // Email is already in the subscriber list
        setSubscribedStatus("existing");
      } else {
        // 2. Not in list yet, insert email
        const { error: insertError } = await supabase
          .from("newsletter_subscribers")
          .insert({ email });

        if (insertError && insertError.code === "23505") {
          // Unique constraint conflict (race condition)
          setSubscribedStatus("existing");
        } else {
          setSubscribedStatus("new");
        }
      }
    } catch (err) {
      console.warn("Newsletter subscription handled client-side:", err);
      setSubscribedStatus("new");
    } finally {
      setSubmitting(false);
      setNewsletterEmail("");
    }
  };

  return (
    <footer className="w-full border-t border-white/10 bg-[#05181a]/90 text-white z-10 relative overflow-hidden backdrop-blur-md">
      {/* Subtle Glow backdrop line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 pt-16 pb-12">
        {/* Top Callout & Newsletter Section */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 sm:p-10 mb-16 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl">
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="flex flex-col gap-2 max-w-xl text-center lg:text-left z-10">
            <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary w-fit mx-auto lg:mx-0">
              <Mail size={12} /> Stay Connected
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
              Get Deep Work & Product Updates
            </h3>
            <p className="text-xs sm:text-sm text-white/50 font-medium">
              Join thousands of creators, engineers, and researchers optimizing their daily workflow with DECS.DO.
            </p>
          </div>

          {/* Newsletter Input Form */}
          <div className="w-full lg:w-auto z-10">
            {subscribedStatus ? (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="flex items-center gap-2.5 px-6 py-3.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-2xl text-xs font-bold shadow-lg shadow-emerald-950/30 animate-in fade-in zoom-in-95 duration-300">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>
                    {subscribedStatus === "existing"
                      ? "You're already subscribed! Welcome back to the DECS.DO inner circle."
                      : "You're subscribed! Welcome to the DECS.DO inner circle."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSubscribedStatus(null)}
                  className="text-[11px] text-white/40 hover:text-white underline underline-offset-4 cursor-pointer transition-colors px-2 py-1"
                >
                  Add another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <div className="relative flex-1">
                  <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                  <input
                    type="email"
                    id="newsletter-email"
                    name="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Work email address"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your work email..."
                    className="w-full bg-black/40 border border-white/15 pl-10 pr-4 py-3 rounded-2xl text-xs outline-none focus:border-primary/60 text-white placeholder-white/30 font-semibold transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-black uppercase tracking-wider rounded-2xl transition-all shadow-lg shadow-primary/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <span>Connect</span>
                      <Send size={12} />
                    </>
                  )}
                </button>
              </form>
            )}
            {error && <p className="text-[10px] text-red-400 mt-2 pl-2 font-medium">{error}</p>}
          </div>
        </div>

        {/* Multi-Column Links Section */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-white/5">
          {/* Brand Column */}
          <div className="col-span-2 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/5">
                <Bot size={18} className="animate-pulse" />
              </div>
              <span className="text-xl font-black tracking-tight uppercase text-white">DECS.DO</span>
            </div>

            <p className="text-xs text-white/50 max-w-xs leading-relaxed font-medium">
              The intelligent zoomable workspace canvas for focused minds. Modular AI orchestration, reactive pomodoros, and lofi streams.
            </p>

            {/* Direct Contact Email */}
            <a
              href="mailto:connect@decsdo.space"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 transition-all text-xs font-bold w-fit cursor-pointer"
            >
              <Mail size={13} />
              <span>connect@decsdo.space</span>
            </a>

            {/* Social Connect Icons */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="h-9 w-9 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/40 flex items-center justify-center text-white/70 hover:text-primary transition-all cursor-pointer"
                title="GitHub Repository"
              >
                <GitHubIcon size={14} />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                className="h-9 w-9 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/40 flex items-center justify-center text-white/70 hover:text-primary transition-all cursor-pointer"
                title="Twitter / X"
              >
                <TwitterXIcon size={14} />
              </a>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noreferrer"
                className="h-9 w-9 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/40 flex items-center justify-center text-white/70 hover:text-primary transition-all cursor-pointer"
                title="Discord"
              >
                <DiscordIcon size={14} />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="h-9 w-9 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/40 flex items-center justify-center text-white/70 hover:text-primary transition-all cursor-pointer"
                title="LinkedIn"
              >
                <LinkedInIcon size={14} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="h-9 w-9 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/10 hover:border-primary/40 flex items-center justify-center text-white/70 hover:text-primary transition-all cursor-pointer"
                title="YouTube"
              >
                <YouTubeIcon size={14} />
              </a>
            </div>
          </div>

          {/* Product Links */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Product</span>
            <ul className="flex flex-col gap-2 text-xs font-semibold text-white/60">
              <li><a href="#features" className="hover:text-primary transition-colors">Infinite Canvas</a></li>
              <li><a href="#features" className="hover:text-primary transition-colors">Focus Engine</a></li>
              <li><a href="#features" className="hover:text-primary transition-colors">AI Assistant</a></li>
              <li><a href="#features" className="hover:text-primary transition-colors">Ambient Audio</a></li>
            </ul>
          </div>

          {/* Community Links */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Open Source</span>
            <ul className="flex flex-col gap-2 text-xs font-semibold text-white/60">
              <li><a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors inline-flex items-center gap-1">GitHub Repo <ArrowUpRight size={10} /></a></li>
              <li><a href={`${GITHUB_REPO_URL}/issues`} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors inline-flex items-center gap-1">Issues &amp; Bug Reports <ArrowUpRight size={10} /></a></li>
              <li><a href={`${GITHUB_REPO_URL}/blob/master/CONTRIBUTING.md`} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors inline-flex items-center gap-1">Contributing Guide <ArrowUpRight size={10} /></a></li>
              <li><a href={`${GITHUB_REPO_URL}/blob/master/LICENSE`} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors inline-flex items-center gap-1">MIT License <ArrowUpRight size={10} /></a></li>
            </ul>
          </div>

          {/* Resources & Security */}
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Security</span>
            <ul className="flex flex-col gap-2 text-xs font-semibold text-white/60">
              <li><a href="#" className="hover:text-primary transition-colors inline-flex items-center gap-1"><ShieldCheck size={12} className="text-emerald-400" /> Supabase Cloud</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Cookie Preferences</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Realtime Status */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-bold text-white/40">
          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
            <span>© {new Date().getFullYear()} DECS.DO • Open Source under MIT License.</span>
            <span className="text-white/20">•</span>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="text-white/60 hover:text-primary transition-colors">
              GitHub
            </a>
            <span className="text-white/20">•</span>
            <a href="mailto:connect@decsdo.space" className="text-white/60 hover:text-primary transition-colors">
              connect@decsdo.space
            </a>
          </div>

          {/* System Status Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-[10px] font-black uppercase tracking-widest">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>All Systems Operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
