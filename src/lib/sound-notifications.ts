export type AlertSoundType = "bell" | "voice" | "chime_voice" | "beep" | "bowl" | "marimba" | "none";

export interface SoundOption {
  id: AlertSoundType;
  name: string;
  desc: string;
}

export const ALERT_SOUND_OPTIONS: SoundOption[] = [
  { id: "bell", name: "Bell Chime", desc: "Resonant, clear harmonic chime" },
  { id: "voice", name: "Voice Alert", desc: "Clear spoken voice announcements" },
  { id: "chime_voice", name: "Chime + Voice", desc: "Harmonic chime followed by spoken alert" },
  { id: "beep", name: "Digital Pulse", desc: "Modern dual-tone focus beep" },
  { id: "bowl", name: "Singing Bowl", desc: "Deep soothing harmonic bowl" },
  { id: "marimba", name: "Upbeat Marimba", desc: "Cheerful 4-note melodic chime" },
  { id: "none", name: "Mute", desc: "Visual only, no audio alert" },
];

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const win = window as Window & { webkitAudioContext?: typeof AudioContext };
    const AudioCtx = window.AudioContext || win.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Uses Speech Synthesis to speak spoken productivity alerts.
 */
export function speakAlert(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn("Speech synthesis error:", err);
  }
}

/**
 * Synthesizes crystal-clear notification chimes using Web Audio API.
 */
export function playAlertSound(type: AlertSoundType = "bell", customMessage?: string, volume: number = 0.85) {
  if (type === "none" || typeof window === "undefined") return;

  if (type === "voice") {
    speakAlert(customMessage || "Nice work! Rest now.");
    return;
  }

  if (type === "chime_voice") {
    playPureTone("bell", volume);
    setTimeout(() => {
      speakAlert(customMessage || "Nice work! Rest now.");
    }, 900);
    return;
  }

  playPureTone(type, volume);
}

function playPureTone(type: "bell" | "beep" | "bowl" | "marimba", volume: number = 0.85) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (type === "bell") {
      // Harmonic Zen Bell Chime
      const freqs = [587.33, 880.0, 1174.66, 1760.0];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        const peak = volume * (0.4 / (idx + 1));
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.85);
      });
    } else if (type === "beep") {
      // Modern Double Beep
      [0, 0.13].forEach((delay, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(idx === 0 ? 880 : 1046.5, now + delay);

        const peak = volume * 0.4;
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(peak, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.13);
      });
    } else if (type === "bowl") {
      // Tibetan Singing Bowl
      const freqs = [392.0, 784.0, 1174.66];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);

        const peak = volume * (0.45 / (idx + 1));
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.55);
      });
    } else if (type === "marimba") {
      // Cheerful 4-Note Melodic Arpeggio
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const delay = idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + delay);

        const peak = volume * 0.4;
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(peak, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + 0.46);
      });
    }
  } catch (err) {
    console.warn("Could not play synthesized audio alert:", err);
  }
}

/**
 * Triggers a browser native desktop notification.
 */
export async function sendPomodoroNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;

  try {
    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon-prod.png",
        silent: true,
      });
    } else if (Notification.permission !== "denied") {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        new Notification(title, {
          body,
          icon: "/favicon-prod.png",
          silent: true,
        });
      }
    }
  } catch (e) {
    console.warn("Could not trigger browser desktop notification:", e);
  }
}

/**
 * Requests browser desktop notification permission.
 */
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
