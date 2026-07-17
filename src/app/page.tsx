"use client";

import React, { useState, useRef } from "react";
import { SettingsDrawer } from "@/components/settings-drawer";
import { InfiniteCanvas, InfiniteCanvasRef } from "@/components/infinite-canvas";
import { FloatingChatInput } from "@/components/floating-chat-input";

export default function Home() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const canvasRef = useRef<InfiniteCanvasRef>(null);

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const handleSendCommand = (message: string) => {
    canvasRef.current?.handleAgentCommand(message);
  };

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
