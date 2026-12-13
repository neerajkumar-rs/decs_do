"use client";

import React, { useState, useRef, useEffect, useCallback, useLayoutEffect, useSyncExternalStore } from "react";
import { Mic, MicOff, Send } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SpeechRecognitionConstructor = new () => any;

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionConstructor;
    webkitSpeechRecognition: SpeechRecognitionConstructor;
  }
}

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface FloatingChatInputProps {
  onSendCommand: (message: string) => void;
  onStartTyping?: () => void;
}

export function FloatingChatInput({ onSendCommand, onStartTyping }: FloatingChatInputProps) {
  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState(""); // live partial transcript while speaking
  const speechSupported = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    () => false
  );
  const [speechError, setSpeechError] = useState("");

  // Ref to track if user actively wants continuous recording
  const shouldListenRef = useRef(false);
  const consecutiveNoSpeechCountRef = useRef(0);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxSessionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const clearVoiceTimers = useCallback(() => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
    if (maxSessionTimeoutRef.current) {
      clearTimeout(maxSessionTimeoutRef.current);
      maxSessionTimeoutRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    shouldListenRef.current = false;
    clearVoiceTimers();
    consecutiveNoSpeechCountRef.current = 0;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setInterimText("");
  }, [clearVoiceTimers]);

  const resetSilenceTimer = useCallback(() => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }
    // Auto-pause listening after 15 seconds of silence/no speech activity
    silenceTimeoutRef.current = setTimeout(() => {
      if (shouldListenRef.current) {
        stopRecognition();
        setSpeechError("Voice input paused due to silence.");
        setTimeout(() => setSpeechError(""), 4000);
      }
    }, 15000);
  }, [stopRecognition]);

  // Cleanup voice recognition on unmount
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearVoiceTimers();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [clearVoiceTimers]);

  const startRecognition = useCallback(() => {
    setSpeechError("");
    const SpeechRecognitionAPI =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognitionAPI) return;

    shouldListenRef.current = true;
    consecutiveNoSpeechCountRef.current = 0;
    clearVoiceTimers();

    // Clean up any existing instance before starting new session
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "en-US";
    recognition.continuous = true;       // continuous async listening mode
    recognition.interimResults = true;    // live partial transcript
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsRecording(true);
      if (onStartTyping) onStartTyping();
      resetSilenceTimer();

      // Maximum session duration guard (3 minutes cap) to prevent infinite loops
      maxSessionTimeoutRef.current = setTimeout(() => {
        if (shouldListenRef.current) {
          if (interimText) {
            setMessage((prev) => (prev + " " + interimText).trim());
          }
          stopRecognition();
          setSpeechError("Maximum recording limit reached (3 mins).");
          setTimeout(() => setSpeechError(""), 4000);
        }
      }, 180000);
    };

    recognition.onresult = (event: SpeechRecognitionResultEventLike) => {
      // If user stopped recording or submitted, ignore delayed async results from browser
      if (!shouldListenRef.current) return;

      // Speech detected: reset silence timer & consecutive error counter
      consecutiveNoSpeechCountRef.current = 0;
      resetSilenceTimer();

      let currentFinal = "";
      let currentInterim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          currentFinal += transcript;
        } else {
          currentInterim += transcript;
        }
      }

      if (currentFinal) {
        setMessage((prev) => {
          const combined = (prev + " " + currentFinal).trim();
          return combined;
        });
        setInterimText("");
      } else {
        setInterimText(currentInterim);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        stopRecognition();
        setSpeechError("Microphone access denied. Please allow microphone permissions.");
        setTimeout(() => setSpeechError(""), 4000);
      } else if (event.error === "audio-capture" || event.error === "no-microphone") {
        stopRecognition();
        setSpeechError("No microphone found or audio stream muted.");
        setTimeout(() => setSpeechError(""), 4000);
      } else if (event.error === "no-speech") {
        consecutiveNoSpeechCountRef.current += 1;
        // If 3 consecutive no-speech cycles pass without any spoken words, stop gracefully
        if (consecutiveNoSpeechCountRef.current >= 3) {
          stopRecognition();
          setSpeechError("No speech detected. Voice input stopped.");
          setTimeout(() => setSpeechError(""), 4000);
        }
      } else if (event.error !== "aborted") {
        setSpeechError(`Voice error: ${event.error}`);
        setTimeout(() => setSpeechError(""), 3000);
      }
    };

    recognition.onend = () => {
      // Auto-restart continuous listening if user actively wants to listen and safeguards haven't stopped it
      if (shouldListenRef.current) {
        try {
          recognition.start();
        } catch {
          setTimeout(() => {
            if (shouldListenRef.current) {
              try {
                recognition.start();
              } catch {
                stopRecognition();
              }
            }
          }, 250);
        }
      } else {
        setIsRecording(false);
        setInterimText("");
        recognitionRef.current = null;
        inputRef.current?.focus();
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      setSpeechError(`Could not start mic: ${msg}`);
      stopRecognition();
    }
  }, [onStartTyping, resetSilenceTimer, clearVoiceTimers, stopRecognition, interimText]);

  const handleMicClick = () => {
    if (isRecording) {
      // Flushes any live interim speech into the committed message upon stopping
      if (interimText) {
        setMessage((prev) => (prev + " " + interimText).trim());
      }
      stopRecognition();
    } else {
      startRecognition();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Combine committed message + any pending live interim transcript instantly
    const fullText = (message + " " + interimText).trim();
    if (!fullText) return;

    if (isRecording) {
      stopRecognition();
    }

    onSendCommand(fullText);
    setMessage("");
    setInterimText("");
  };

  // Display text: combine committed message + live interim transcript
  const displayValue = interimText
    ? `${message}${message ? " " : ""}${interimText}`
    : message;

  // Auto-scroll input horizontally to the rightmost edge as user speaks/types live
  useLayoutEffect(() => {
    if (inputRef.current) {
      inputRef.current.scrollLeft = inputRef.current.scrollWidth;
    }
  }, [displayValue]);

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
          className={`flex-1 bg-transparent text-[16px] outline-none border-none h-full px-3 transition-colors ${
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
