"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, LayoutGrid, Music, Bot, Shield } from "lucide-react";

interface WorkspaceLoaderProps {
  isLoading: boolean;
}

const STAGES = [
  { icon: Shield, label: "Verifying Session & Profile Security...", color: "text-emerald-400" },
  { icon: LayoutGrid, label: "Fetching Custom Workspace Layout...", color: "text-teal-400" },
  { icon: Flame, label: "Restoring Focus Streak & Priorities...", color: "text-orange-400" },
  { icon: Music, label: "Initializing Ambient Audio Streams...", color: "text-purple-400" },
  { icon: Bot, label: "Connecting AI Workspace Assistant...", color: "text-emerald-400" },
];

const MIN_DISPLAY_DURATION = 1200; // Guarantee 1.2s smooth loading sequence

export function WorkspaceLoader({ isLoading }: WorkspaceLoaderProps) {
  const [currentStage, setCurrentStage] = useState(0);
  const [shouldShow, setShouldShow] = useState(isLoading);
  const mountTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (isLoading) {
      mountTimeRef.current = Date.now();
      const startTimer = setTimeout(() => {
        setShouldShow(true);
        setCurrentStage(0);
      }, 0);
      return () => clearTimeout(startTimer);
    } else {
      const startedAt = mountTimeRef.current ?? Date.now();
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, MIN_DISPLAY_DURATION - elapsed);
      const timer = setTimeout(() => {
        setShouldShow(false);
      }, remaining);
      return () => clearTimeout(timer);
    }
  }, [isLoading]);

  const isVisible = isLoading || shouldShow;

  // Strictly forward stage progression (0 -> 1 -> 2 -> 3 -> 4), never in reverse
  useEffect(() => {
    if (!isVisible) return;
    const stepInterval = Math.floor(MIN_DISPLAY_DURATION / STAGES.length);
    const interval = setInterval(() => {
      setCurrentStage((prev) => Math.min(prev + 1, STAGES.length - 1));
    }, stepInterval);
    return () => clearInterval(interval);
  }, [isVisible]);

  const targetProgress = ((currentStage + 1) / STAGES.length) * 100;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#081c1e] text-white select-none overflow-hidden"
        >
          {/* Subtle Background Radial Lights */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-emerald-500/10 rounded-full blur-[150px] pointer-events-none animate-pulse" />
          <div className="absolute top-1/3 left-1/3 w-[450px] h-[450px] bg-teal-500/10 rounded-full blur-[130px] pointer-events-none" />

          {/* Central Opaque Card Container */}
          <div className="relative z-10 flex flex-col items-center max-w-sm w-full p-8 rounded-3xl bg-[#0b2b2f] border border-white/10 shadow-2xl text-center">
            
            {/* Pulsing Animated Icon Container */}
            <div className="relative mb-6 flex items-center justify-center">
              {/* Outer Rotating Glowing Ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                className="w-20 h-20 rounded-full border-2 border-dashed border-emerald-400/50 p-1"
              />
              
              {/* Inner Pulsing Circle */}
              <div className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <AnimatePresence mode="wait">
                  {React.createElement(STAGES[currentStage].icon, {
                    key: currentStage,
                    size: 26,
                    className: `${STAGES[currentStage].color} transition-colors duration-200 animate-pulse`
                  })}
                </AnimatePresence>
              </div>
            </div>

            {/* Title & Branding */}
            <h1 className="text-2xl font-black tracking-tight uppercase text-white flex items-center gap-2 mb-1">
              DECS.DO
              <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                Workspace
              </span>
            </h1>
            <p className="text-[11px] text-white/50 font-medium mb-6 uppercase tracking-wider">
              Intelligent Focus Workspace
            </p>

            {/* Stage Indicator Progress Line — Strictly forward progress from 0% to 100% */}
            <div className="w-full bg-black/40 rounded-full h-1.5 mb-4 overflow-hidden relative border border-white/5">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-300 rounded-full"
                initial={{ width: "0%" }}
                animate={{ width: `${targetProgress}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              />
            </div>

            {/* Dynamic Stage Text */}
            <div className="h-6 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentStage}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs font-semibold text-white/90"
                >
                  {STAGES[currentStage].label}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
