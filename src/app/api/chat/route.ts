import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/auth";
import { decrypt } from "@/lib/encryption";
import { buildWorkspaceCapabilitiesManifest, getAvailableThemesSummary } from "@/lib/workspace-capabilities";
import { limitBioWords } from "@/lib/user-bio";

interface TodoTaskInput {
  id: string;
  text: string;
  completed?: boolean;
  urgent?: boolean;
  important?: boolean;
  pinned?: boolean;
}

interface ChatMessageInput {
  sender?: string;
  text?: string;
}

export async function POST(request: Request) {
  try {
    const { messages, todoTasks = [], pomodoroState, mode, userBio, clientApiKey, themeContext, selectedModel } = await request.json();
    const requestedModel = typeof selectedModel === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(selectedModel)
      ? selectedModel
      : "";

    const user = await getAuthenticatedUser(request);
    let actualKey = "";

    if (user) {
      // Authenticated user: retrieve and decrypt their secure key from database
      try {
        const authHeader = request.headers.get("Authorization");
        const token = authHeader?.split(" ")[1];
        const supabase = getSupabaseServerClient(token);
        const { data } = await supabase
          .from("user_profiles")
          .select("gemini_key")
          .eq("id", user.id)
          .single();
        if (data?.gemini_key) {
          actualKey = decrypt(data.gemini_key) ?? "";
        }
      } catch (e) {
        console.warn("Could not retrieve secure profile key for chat:", e);
      }
    } else {
      // Demo / unauthenticated user: use client-supplied temporary session key
      if (typeof clientApiKey === "string" && clientApiKey.trim()) {
        actualKey = clientApiKey.trim();
      }
    }

    if (!actualKey) {
      if (!user) {
        return NextResponse.json(
          { error: "Please enter your Gemini API Key in the Control Center drawer to use the AI assistant in demo mode." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please configure it in the Control Center drawer." },
        { status: 400 }
      );
    }

    // Direct AI Eisenhower Matrix Categorization Mode
    if (mode === "categorize_matrix") {
      let bioContext = userBio;
      if (!bioContext && user) {
        try {
          const authHeader = request.headers.get("Authorization");
          const token = authHeader?.split(" ")[1];
          const supabase = getSupabaseServerClient(token);
          const { data } = await supabase.from("user_profiles").select("user_bio").eq("id", user.id).single();
          if (data?.user_bio) bioContext = data.user_bio;
        } catch {
          // Ignore optional user bio lookup errors
        }
      }

      // Bug #1: Sanitize user-supplied strings before injecting into AI prompt to prevent JSON/prompt injection
      const safeBio = limitBioWords(String(bioContext || "General user seeking optimal task organization.")).replace(/"/g, "'");
      const typedTodoTasks = Array.isArray(todoTasks) ? (todoTasks as TodoTaskInput[]) : [];
      const safeTasks = typedTodoTasks.map((t, idx) =>
        `${idx + 1}. ID: "${String(t.id)}" | Task: "${String(t.text).replace(/"/g, "'").slice(0, 200)}"`
      ).join("\n");

      const categorizePrompt = `You are an expert AI productivity assistant. Categorize each task into the Eisenhower Matrix based strictly on the user's personal role, goals, and priority hierarchy.

USER ROLE, CONTEXT & PRIORITIES:
"${safeBio}"

TASKS TO CATEGORIZE:
${safeTasks}

EISENHOWER MATRIX CLASSIFICATION RULES:
- Quadrant 1 (Urgent: true, Important: true) -> "Do First": Imminent exams/test prep, critical deadlines matching primary academic/work goals.
- Quadrant 2 (Urgent: true, Important: false) -> "Delegate / Quick": Urgent minor admin items, interruptions, quick non-essential chores.
- Quadrant 3 (Urgent: false, Important: true) -> "Schedule": Strategic priorities, learning skills, long-term creative projects.
- Quadrant 4 (Urgent: false, Important: false) -> "Eliminate": Trivial items, low priority distractions.

Return ONLY a valid JSON array. Each object MUST include:
- "id": string (the exact task ID)
- "text": string (the exact task text)
- "urgent": boolean
- "important": boolean`;

      // Bug #2: Guard empty tasks - no point calling Gemini if nothing to categorize
      if (todoTasks.length === 0) {
        return NextResponse.json({ categorizedTasks: [] });
      }

      try {
        const matrixModels = [...new Set([requestedModel, "gemini-2.5-flash"].filter(Boolean))];
        let response: Response | null = null;
        for (const modelName of matrixModels) {
          response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(actualKey)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: categorizePrompt }] }],
                generationConfig: {
                  response_mime_type: "application/json",
                  temperature: 0.1,
                },
              }),
            }
          );
          if (response.ok) break;
        }

        // Bug #2: Check HTTP status before parsing — avoids JSON.parse crash on 429/503 error pages
        if (!response?.ok) {
          if (!response) throw new Error("No available model could be tried.");
          const errBody = await response.text();
          console.error(`AI categorization HTTP error ${response.status}:`, errBody);
          return NextResponse.json(
            { categorizedTasks: [], error: `AI service returned status ${response.status}. Please try again.` },
            { status: 200 } // Return 200 so client handles gracefully
          );
        }

        const aiData = await response.json();
        const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
        let classified: Array<{ id: string; text: string; urgent: boolean; important: boolean }> = [];
        if (rawText) {
          try {
            const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
            classified = JSON.parse(cleanText);
          } catch (e) {
            console.error("Error parsing AI matrix categorization JSON:", e, "rawText was:", rawText);
          }
        }

        return NextResponse.json({ categorizedTasks: classified });
      } catch (err) {
        console.error("Error in AI categorization:", err);
        return NextResponse.json({ categorizedTasks: [] });
      }
    }

    const capabilitiesManifest = buildWorkspaceCapabilitiesManifest();
    const { themeList } = getAvailableThemesSummary();
    const validThemeIds = themeList.map(t => `"${t.id}"`).join(" | ");

    const currentThemeInfo = themeContext
      ? `Active Theme: "${themeContext.currentTheme || "teal"}" (Accent: ${themeContext.currentAccent || "#52D1DC"})`
      : "Active Theme: (not specified, defaults to current workspace theme)";

    const userBioInfo = userBio
      ? `User Bio & Priority Context: "${limitBioWords(String(userBio)).replace(/"/g, "'")}"`
      : "User Bio: (not set yet)";

    const typedTodoTasks = Array.isArray(todoTasks) ? (todoTasks as TodoTaskInput[]) : [];
    const tasksSummary = typedTodoTasks.length === 0 
      ? "No tasks currently in the todo list."
      : typedTodoTasks.map((t) => `- [${t.completed ? "x" : " "}] "${t.text}" (ID: ${t.id}, Urgent: ${t.urgent}, Important: ${t.important}, Pinned: ${t.pinned})`).join("\n");

    const pomoSummary = pomodoroState 
      ? `Mode: ${pomodoroState.mode}, Running: ${pomodoroState.isRunning}, Time Remaining: ${Math.floor(pomodoroState.timeRemaining / 60)}m ${pomodoroState.timeRemaining % 60}s, Linked Task ID: ${pomodoroState.activeTaskId || "none"}`
      : "No active Focus Timer state.";

    const systemInstruction = `You are the AI Assistant and workspace orchestrator of Decs.do, an aesthetic productivity cockpit on an infinite 2D canvas.
You have real agentic control over the user's workspace: you can manage their todo list, control their focus timer, play flow music, change themes and accents, and navigate the canvas.
You must respond ONLY with a single JSON object. Do not include markdown wraps like \`\`\`json or any other text before/after the JSON. Just return pure JSON.

Your JSON response must follow this schema:
{
  "reply": "A helpful, friendly, natural message to show to the user (e.g. 'Switched to Minimal Dark mode and added your exam prep task.')",
  "actions": [
     // An array of action objects to execute in the workspace, or empty [] if none are required
  ]
}

Tone & Response Guidelines:
- Keep your "reply" friendly, clear, natural, and helpful (typically 1 to 3 sentences). Avoid wordy fluff.
- If the user asks about workspace features, how to use any tool, or what themes exist, consult the Capabilities Manifest below and clearly explain what the feature is and how to use it.
- When the user asks you to perform an action (or multiple actions), generate the corresponding actions in the "actions" array. You can return MULTIPLE actions in order to execute full multi-step workflows in a single turn.
- If asked a general informational question, answer it in the "reply" and leave "actions" empty.

Available Actions:
1. { "type": "zoom_in" } : Zoom in on the canvas viewport
2. { "type": "zoom_out" } : Zoom out of the canvas viewport
3. { "type": "recenter_canvas" } : Reset zoom and fit all widgets centered
4. { "type": "focus_widget", "widgetType": "todo" | "pomodoro" | "assistant" | "media" } : Focus & center on a specific widget
5. { "type": "add_todo_task", "text": "string" } : Add a task to the Priority Todo List
6. { "type": "toggle_todo_task", "text": "string" } : Complete/uncomplete a task matching exact text
7. { "type": "delete_todo_task", "text": "string" } : Delete a task matching text from the Todo List
8. { "type": "delete_all_todo_tasks" } : Delete/clear all tasks from the Todo List
9. { "type": "pin_todo_task", "text": "string" } : Star/pin a task to the top 3 daily priorities
10. { "type": "ai_prioritize_tasks" } : Run AI Eisenhower Matrix classification & sorting on all tasks using User Bio context
11. { "type": "start_pomodoro" } : Start the focus timer countdown
12. { "type": "pause_pomodoro" } : Pause the focus timer countdown
13. { "type": "reset_pomodoro" } : Reset the focus timer session duration
14. { "type": "link_todo_task", "taskId": "string" } : Link a task (by text or ID) to the focus timer
15. { "type": "update_pomo_durations", "focusMins": number, "breakMins": number } : Update session focus and break times
16. { "type": "set_pomo_animation", "animationType": "ring" | "water" | "tree" } : Set focus timer visual style
17. { "type": "play_media" } : Play the ambient study music
18. { "type": "pause_media" } : Pause the ambient study music
19. { "type": "next_media" } : Play the next song/track
20. { "type": "previous_media" } : Play the previous song/track
21. { "type": "add_custom_media_link", "url": "string" } : Add a custom YouTube video/playlist link to user's personalized ambient player
22. { "type": "set_media_volume", "volume": number } : Set ambient music player volume (0.0 to 1.0)
23. { "type": "select_playlist", "playlistIndex": number } : Change to a playlist by index
24. { "type": "move_widget", "widgetType": "todo" | "pomodoro" | "agent-chat" | "media", "gridCol": 1 | 2, "gridRow": 1 | 2 } : Move a widget to another grid slot
25. { "type": "set_theme", "theme": ${validThemeIds} } : Set the workspace style theme (dynamically supported: all current and new themes)
26. { "type": "set_accent", "accent": "string" } : Set accent color (hex code like #3B82F6, #52D1DC, #E879F9)
27. { "type": "clear_chat_history" } : Clear all conversation/chat history
28. { "type": "update_user_bio", "bio": "string" } : Update the user's personal role & bio context for AI task prioritization

Current Workspace Context:
--- Active Theme ---
${currentThemeInfo}

--- User Context ---
${userBioInfo}

--- Active Todo Tasks ---
${tasksSummary}

--- Focus Timer State ---
${pomoSummary}

--- Workspace Capabilities & Feature Manifest ---
${capabilitiesManifest}
`;

    // Bug #3: Guard against missing/non-array or empty messages — Gemini requires at least 1 user message
    const typedMessages = Array.isArray(messages) ? (messages as ChatMessageInput[]) : [];
    const validMessages = typedMessages.filter((m) => typeof m.text === "string" && m.text.trim().length > 0);
    if (validMessages.length === 0) {
      return NextResponse.json(
        { error: "No valid messages to process." },
        { status: 400 }
      );
    }

    const contents = validMessages.map((m) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text ?? "" }]
    }));

    const candidateModels = [
      requestedModel,
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-1.5-flash-latest",
      "gemini-1.5-pro",
      "gemini-1.5-flash"
    ].filter((modelName, index, models) => modelName && models.indexOf(modelName) === index);

    let responseText = "";
    let successfulModel = "";
    let lastError = "";

    for (const modelName of candidateModels) {
      const isGemma = modelName.toLowerCase().includes("gemma");
      
      const currentSystemInstruction = isGemma
        ? `${systemInstruction}\n\nGEMMA GUIDELINE: Keep your "reply" concise, helpful, and direct (max 2-3 short sentences). Avoid unnecessary pleasantries.`
        : systemInstruction;

      const currentPayload = {
        contents,
        systemInstruction: {
          parts: [{ text: currentSystemInstruction }]
        },
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: isGemma ? 512 : 2048
        }
      };

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${actualKey}`;
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentPayload)
        });

        if (response.ok) {
          const resJson = await response.json();
          const text = resJson.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text.trim()) {
            responseText = text;
            successfulModel = modelName;
            break; // Successfully got response, exit loop!
          }
        } else {
          const errBody = await response.text();
          console.warn(`Model ${modelName} returned status ${response.status}:`, errBody);
          lastError = `${modelName} (${response.status})`;
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(`Model ${modelName} fetch error:`, message);
        lastError = `${modelName} error: ${message}`;
      }
    }

    if (!responseText) {
      return NextResponse.json(
        { error: `All model fallback attempts failed. Last status: ${lastError}` },
        { status: 500 }
      );
    }

    // Try parsing the text response from Gemini/Gemma
    let jsonText = responseText.trim();
    
    // 1. Strip markdown code block markers if the model included them (e.g. ```json ... ```)
    if (jsonText.startsWith("```")) {
      const firstLineEnd = jsonText.indexOf("\n");
      const lastLineStart = jsonText.lastIndexOf("```");
      if (firstLineEnd !== -1 && lastLineStart !== -1 && lastLineStart > firstLineEnd) {
        jsonText = jsonText.substring(firstLineEnd + 1, lastLineStart).trim();
      } else {
        jsonText = jsonText.replace(/^```(json)?|```$/g, "").trim();
      }
    }
    
    // 2. If it still doesn't start with '{', look for the first brace pair to isolate the JSON
    if (!jsonText.startsWith("{")) {
      const startIdx = jsonText.indexOf("{");
      const endIdx = jsonText.lastIndexOf("}");
      if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        jsonText = jsonText.substring(startIdx, endIdx + 1).trim();
      }
    }

    let result;
    try {
      result = JSON.parse(jsonText);
    } catch (parseError) {
      console.warn("Failed to parse JSON response, attempting JSON repair", parseError);
      
      // Extract clean reply text even if JSON string was truncated mid-response (e.g. { "reply": "text... )
      const replyMatch = jsonText.match(/"reply"\s*:\s*"([\s\S]*?)(?:"|$)/);
      if (replyMatch && replyMatch[1]) {
        let cleanText = replyMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\').trim();
        cleanText = cleanText.replace(/"\s*\}?$/, "");
        result = {
          reply: cleanText,
          actions: []
        };
      } else {
        const cleanFallback = responseText.replace(/^\s*\{\s*"reply"\s*:\s*"/i, "").replace(/"\s*\}?\s*$/i, "").trim();
        result = {
          reply: cleanFallback || responseText,
          actions: []
        };
      }
    }

    // Double-railguard for Gemma: ensure reply is kept reasonably concise if Gemma returned overly long text
    if (successfulModel.toLowerCase().includes("gemma") && result.reply) {
      const sentences = result.reply.split(/(?<=[.!?])\s+/);
      if (sentences.length > 3) {
        result.reply = sentences.slice(0, 3).join(" ");
      }
    }

    return NextResponse.json({ ...result, modelUsed: successfulModel });

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to process request";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
