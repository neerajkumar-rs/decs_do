import { themes, ThemeType } from "@/lib/theme-context";

export interface WorkspaceToolCapability {
  id: string;
  name: string;
  category: "productivity" | "audio" | "intelligence" | "canvas";
  description: string;
  howToUse: string;
  supportedActions: string[];
}

/**
 * Centrally registered workspace tools and their capabilities.
 * Adding any new tool/widget here automatically makes the AI Assistant
 * understand what it is, how to use it, and which actions control it.
 */
export const WORKSPACE_TOOLS: Record<string, WorkspaceToolCapability> = {
  assistant: {
    id: "assistant",
    name: "Assistant",
    category: "intelligence",
    description: "Your autonomous workspace AI orchestrator powered by Gemini.",
    howToUse: "Ask questions, manage your tasks, control the focus timer, change themes, or rearrange the canvas using natural language.",
    supportedActions: ["clear_chat_history", "focus_widget"]
  },
  todo: {
    id: "todo",
    name: "Priority Todo List",
    category: "productivity",
    description: "Task management matrix supporting List View and 4-Quadrant Eisenhower Matrix (Do First, Delegate, Schedule, Eliminate).",
    howToUse: "Add tasks, star/pin top 3 daily priorities, click Eisenhower matrix to auto-tag urgent/important based on your bio role, or ask the Assistant to manage tasks.",
    supportedActions: [
      "add_todo_task",
      "toggle_todo_task",
      "delete_todo_task",
      "delete_all_todo_tasks",
      "pin_todo_task",
      "ai_prioritize_tasks",
      "link_todo_task",
      "focus_widget"
    ]
  },
  pomodoro: {
    id: "pomodoro",
    name: "Focus Timer",
    category: "productivity",
    description: "Reactive focus & break timer with liquid hydration, growing tree, and ring visualizers, linked to active todo tasks and daily focus streaks.",
    howToUse: "Link any task to the timer, start/pause countdown, customize focus and short break durations in settings, or switch visual animations (ring, water, tree).",
    supportedActions: [
      "start_pomodoro",
      "pause_pomodoro",
      "reset_pomodoro",
      "update_pomo_durations",
      "set_pomo_animation",
      "link_todo_task",
      "focus_widget"
    ]
  },
  media: {
    id: "media",
    name: "Ambient Player",
    category: "audio",
    description: "Flow-state ambient audio player with curated binaural lofi, deep brown noise, rainy study beats, synthwave, and custom YouTube stream support.",
    howToUse: "Select a curated playlist, play/pause/skip tracks, adjust volume, or paste any YouTube URL to stream personal study audio.",
    supportedActions: [
      "play_media",
      "pause_media",
      "next_media",
      "previous_media",
      "add_custom_media_link",
      "set_media_volume",
      "select_playlist",
      "focus_widget"
    ]
  },
  canvas: {
    id: "canvas",
    name: "Infinite Canvas",
    category: "canvas",
    description: "2D infinite drag-and-pan grid workspace with dynamic zoom, recentering, and modular tile arrangement.",
    howToUse: "Drag any widget header to move it, pinch/wheel to zoom anchored at cursor, click AI Focus buttons to fly to widgets, or ask Assistant to zoom in/out.",
    supportedActions: ["zoom_in", "zoom_out", "recenter_canvas", "move_widget", "focus_widget"]
  }
};

/**
 * Returns a dynamically derived summary of all available themes.
 * When anyone adds a new theme to `themes` in `theme-context.tsx`,
 * this function automatically reflects it without requiring prompt updates.
 */
export function getAvailableThemesSummary(): {
  themeList: { id: string; name: string; isLight: boolean; defaultAccent: string }[];
  formattedThemeDescription: string;
} {
  const themeList = (Object.keys(themes) as ThemeType[]).map((key) => {
    const config = themes[key];
    return {
      id: key,
      name: config.name,
      isLight: Boolean(config.isLight),
      defaultAccent: config.defaultAccent
    };
  });

  const formattedThemeDescription = themeList
    .map((t) => `- "${t.id}" (${t.name}) [${t.isLight ? "Light Mode" : "Dark Mode"}, default accent: ${t.defaultAccent}]`)
    .join("\n");

  return { themeList, formattedThemeDescription };
}

/**
 * Builds the comprehensive Workspace Capabilities Manifest used to instruct
 * the AI Assistant on what features exist, what each tool does, and how to use it.
 */
export function buildWorkspaceCapabilitiesManifest(): string {
  const { formattedThemeDescription } = getAvailableThemesSummary();

  const toolsManifest = Object.values(WORKSPACE_TOOLS)
    .map(
      (tool) => `### ${tool.name} (ID: "${tool.id}")
- Description: ${tool.description}
- How to Use: ${tool.howToUse}`
    )
    .join("\n\n");

  return `=== DECS.DO WORKSPACE CAPABILITIES MANIFEST ===

${toolsManifest}

### Workspace Themes & Personalization
Available Themes:
${formattedThemeDescription}

Personalization Capabilities:
- The user can switch to any of the themes above at any time.
- The user can set custom hex accent colors (e.g. #3B82F6, #52D1DC, #E879F9, etc.).
- The user can define a personal role & bio context used to categorize tasks in the Eisenhower Matrix.
=== END CAPABILITIES MANIFEST ===`;
}
