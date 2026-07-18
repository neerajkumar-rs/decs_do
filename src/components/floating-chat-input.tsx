"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Mic, MicOff, Send } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SpeechRecognitionConstructor = new () => any;

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionConstructor;
    webkitSpeechRecognition: SpeechRecognitionConstructor;
  }
}

interface FloatingChatInputProps {
  onSendCommand: (message: string) => void;
  onStartTyping?: () => void;
}

export function FloatingChatInput({ onSendCommand, onStartTyping }: FloatingChatInputProps) {
  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState(""); // live partial transcript while speaking
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState("");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check browser support on mount
  useEffect(() => {
    const SpeechRecognitionAPI =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    setSpeechSupported(!!SpeechRecognitionAPI);
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setInterimText("");
  }, []);

  const startRecognition = useCallback(() => {
    setSpeechError("");
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "en-US";
    recognition.continuous = false;       // single utterance mode
    recognition.interimResults = true;    // show partial results while speaking
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
      setInterimText("");
      if (onStartTyping) onStartTyping();
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      // Append final result to existing typed message
      if (finalTranscript) {
        setMessage((prev) => {
          const combined = (prev + " " + finalTranscript).trim();
          return combined;
        });
        setInterimText("");
      } else {
        setInterimText(interimTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      setIsRecording(false);
      setInterimText("");
      if (event.error === "not-allowed") {
        setSpeechError("Microphone access denied. Please allow microphone permissions.");
      } else if (event.error === "no-speech") {
        setSpeechError("No speech detected. Try again.");
      } else if (event.error !== "aborted") {
        setSpeechError(`Voice error: ${event.error}`);
      }
      // Auto-clear error after 3 seconds
      setTimeout(() => setSpeechError(""), 3000);
    };

    recognition.onend = () => {
      setIsRecording(false);
      setInterimText("");
      recognitionRef.current = null;
      // Focus input after recognition ends so user can edit/send
      inputRef.current?.focus();
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [onStartTyping]);

  const handleMicClick = () => {
    if (isRecording) {
      stopRecognition();
    } else {
      startRecognition();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalMessage = message.trim();
    if (!finalMessage) return;
    // If still recording, stop first
    if (isRecording) stopRecognition();
    onSendCommand(finalMessage);
    setMessage("");
    setInterimText("");
  };

  // Display text: combine committed message + live interim transcript
  const displayValue = interimText
    ? `${message}${message ? " " : ""}${interimText}`
    : message;

  const placeholderText = isRecording
    ? "Listening… speak now"
    : speechSupported
    ? "Ask your assistant… or tap 🎤 to speak"
    : "Ask your assistant… (e.g. 'start timer')";

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 flex flex-col items-center gap-1.5 pointer-events-auto">
      {/* Speech error toast */}
      {speechError && (
        <div className="text-[10px] font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full backdrop-blur-md animate-fade-in">
          {speechError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`w-full flex items-center bg-card/85 backdrop-blur-md rounded-full border h-12 px-2.5 shadow-2xl transition-all duration-200 ${
          isRecording
            ? "border-red-500/50 shadow-red-500/10"
            : "border-white/10 hover:border-white/15 focus-within:border-primary/50"
        }`}
      >
        {/* Left: Mic Button */}
        <button
          type="button"
          onClick={handleMicClick}
          disabled={!speechSupported}
          className={`flex h-9 w-9 items-center justify-center bg-transparent cursor-pointer transition-all hover:scale-110 flex-shrink-0 outline-none border-none disabled:opacity-30 disabled:cursor-not-allowed ${
            isRecording ? "text-red-500" : "text-white/60 hover:text-white"
          }`}
          title={
            !speechSupported
              ? "Voice input not supported in this browser"
              : isRecording
              ? "Stop recording"
              : "Start voice input"
          }
        >
          {/* Pulsing ring when recording */}
          <span className="relative flex items-center justify-center">
            {isRecording && (
              <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-30 animate-ping" />
            )}
            {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
          </span>
        </button>

        {/* Center: Input Box — shows combined committed + interim text */}
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onFocus={onStartTyping}
          onChange={(e) => {
            // Only allow editing when not mid-recognition
            if (!isRecording) {
              setMessage(e.target.value);
              if (e.target.value.length === 1 && onStartTyping) {
                onStartTyping();
              }
            }
          }}
          placeholder={placeholderText}
          readOnly={isRecording}
          className={`flex-1 bg-transparent text-[15px] outline-none border-none h-full px-3 transition-colors ${
            isRecording
              ? "text-red-300/80 placeholder-red-400/40 cursor-default"
              : "text-white placeholder-white/30"
          }`}
        />

        {/* Right: Send Button */}
        <button
          type="submit"
          disabled={!message.trim() && !interimText.trim()}
          className={`flex h-9 w-9 items-center justify-center bg-transparent transition-all hover:scale-110 cursor-pointer flex-shrink-0 outline-none border-none ${
            message.trim() || interimText.trim()
              ? "text-primary hover:text-primary/95"
              : "text-white/20 cursor-not-allowed"
          }`}
          title="Send Command"
        >
          <Send size={17} />
        </button>
      </form>
    </div>
  );
}
