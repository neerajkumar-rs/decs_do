"use client";

import React, { useState } from "react";
import { Mic, MicOff, Send } from "lucide-react";

interface FloatingChatInputProps {
  onSendCommand: (message: string) => void;
  onStartTyping?: () => void;
}

export function FloatingChatInput({ onSendCommand, onStartTyping }: FloatingChatInputProps) {
  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    onSendCommand(message);
    setMessage("");
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 flex items-center bg-card/85 backdrop-blur-md rounded-full border border-white/10 h-12 px-2.5 shadow-2xl hover:border-white/15 focus-within:border-primary/50 transition-colors pointer-events-auto"
    >
      {/* Left: Naked Mic Icon Button */}
      <button
        type="button"
        onClick={() => setIsRecording(!isRecording)}
        className={`flex h-9 w-9 items-center justify-center bg-transparent cursor-pointer transition-all hover:scale-110 flex-shrink-0 outline-none border-none ${
          isRecording ? "text-red-500 animate-pulse" : "text-white/60 hover:text-white"
        }`}
        title={isRecording ? "Stop Recording" : "Use Voice Input"}
      >
        {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
      </button>

      {/* Center: Input Box */}
      <input
        type="text"
        value={message}
        onFocus={onStartTyping}
        onChange={(e) => {
          setMessage(e.target.value);
          if (e.target.value.length === 1 && onStartTyping) {
            onStartTyping();
          }
        }}
        placeholder={isRecording ? "Listening to voice input..." : "Ask your assistant... (e.g. 'focus timer' or 'reset')"}
        className="flex-1 bg-transparent text-[15px] text-white placeholder-white/30 outline-none border-none h-full px-3"
      />

      {/* Right: Naked Send Icon Button */}
      <button
        type="submit"
        disabled={!message.trim()}
        className={`flex h-9 w-9 items-center justify-center bg-transparent transition-all hover:scale-110 cursor-pointer flex-shrink-0 outline-none border-none ${
          message.trim() 
            ? "text-primary hover:text-primary/95" 
            : "text-white/20 cursor-not-allowed"
        }`}
        title="Send Command"
      >
        <Send size={17} />
      </button>
    </form>
  );
}
