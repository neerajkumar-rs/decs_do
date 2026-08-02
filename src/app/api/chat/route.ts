import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/auth";
import { decrypt } from "@/lib/encryption";

export async function POST(request: Request) {
  try {
    // Require authentication — no anonymous chat API access
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to use the AI assistant." },
        { status: 401 }
      );
    }

    const { messages, query, todoTasks = [], pomodoroState, mode, userBio } = await request.json();

    let decryptedDbKey = "";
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
        decryptedDbKey = decrypt(data.gemini_key) ?? "";
      }
    } catch (e) {
      console.warn("Could not retrieve secure profile key for chat:", e);
    }

    // In production: only use the user's own DB key — no env fallback.
    // In local dev: fall back to GEMINI_API_KEY from .env.local for convenience.
    const isDev = process.env.NODE_ENV !== "production";
    const actualKey = decryptedDbKey || (isDev ? process.env.GEMINI_API_KEY : undefined);
    if (!actualKey) {
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please configure it in the Control Center drawer." },
        { status: 400 }
      );
    }

    // Direct AI Eisenhower Matrix Categorization Mode
    if (mode === "categorize_matrix") {
      let bioContext = userBio;
      if (!bioContext) {
        try {
          const authHeader = request.headers.get("Authorization");
          const token = authHeader?.split(" ")[1];
          const supabase = getSupabaseServerClient(token);
          const { data } = await supabase.from("user_profiles").select("user_bio").eq("id", user.id).single();
          if (data?.user_bio) bioContext = data.user_bio;
        } catch (e) {}
      }

      // Bug #1: Sanitize user-supplied strings before injecting into AI prompt to prevent JSON/prompt injection
      const safeBio = (bioContext || "General user seeking optimal task organization.").replace(/"/g, "'").slice(0, 800);
      const safeTasks = todoTasks.map((t: any, idx: number) =>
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
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${actualKey}`,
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

        // Bug #2: Check HTTP status before parsing — avoids JSON.parse crash on 429/503 error pages
        if (!response.ok) {
          const errBody = await response.text();
          console.error(`AI categorization HTTP error ${response.status}:`, errBody);
          return NextResponse.json(
            { categorizedTasks: [], error: `AI service returned status ${response.status}. Please try again.` },
            { status: 200 } // Return 200 so client handles gracefully
          );
        }

        const aiData = await response.json();
        const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
        let classified: any[] = [];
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

    const tasksSummary = todoTasks.length === 0 
      ? "No tasks currently in the todo list."
      : todoTasks.map((t: any) => `- [${t.completed ? "x" : " "}] "${t.text}" (ID: ${t.id}, Urgent: ${t.urgent}, Important: ${t.important}, Pinned: ${t.pinned})`).join("\n");

    const pomoSummary = pomodoroState 
      ? `Mode: ${pomodoroState.mode}, Running: ${pomodoroState.isRunning}, Time Remaining: ${Math.floor(pomodoroState.timeRemaining / 60)}m ${pomodoroState.timeRemaining % 60}s, Linked Task ID: ${pomodoroState.activeTaskId || "none"}`
      : "No active Focus Timer state.";

    const systemInstruction = `You are the brain of an agentic infinite canvas workspace containing three pre-spawned widgets: "Agent Chats" (chat box), "Priority Todo List" (Todo tracker), and "Focus Timer" (Pomodoro).
You must respond ONLY with a single JSON object. Do not include markdown wraps like \`\`\`json or any other text before/after the JSON. Just return pure JSON.

Your JSON response must follow this schema:
{
  "reply": "A helpful, friendly, PA-like message to show to the user in a chat window (e.g. 'Sure! I have added that task to your list.')",
  "actions": [
     // An array of action objects to perform in order, or empty if no action is needed
  ]
}

CRITICAL: Keep your "reply" extremely short, concise, and direct (max 2 sentences, ideally 1). Avoid wordy explanations, greeting fluff, or formatting excess to save response tokens ("penny pincher mode").

Available Actions:
1. { "type": "zoom_in" } : Zoom in on the canvas viewport
2. { "type": "zoom_out" } : Zoom out of the canvas viewport
3. { "type": "recenter_canvas" } : Reset zoom and fit all widgets centered
4. { "type": "add_todo_task", "text": "string" } : Add a task to the Priority Todo List
5. { "type": "toggle_todo_task", "text": "string" } : Complete/uncomplete a task matching the exact task text
6. { "type": "delete_todo_task", "text": "string" } : Delete a task matching the text from the Todo List
7. { "type": "delete_all_todo_tasks" } : Delete/clear all tasks from the Todo List
8. { "type": "pin_todo_task", "text": "string" } : Star/pin a task to the top 3 daily priorities
9. { "type": "ai_prioritize_tasks" } : Run AI Eisenhower Matrix classification & sorting on all tasks using User Bio context
10. { "type": "start_pomodoro" } : Start the focus timer countdown
11. { "type": "pause_pomodoro" } : Pause the focus timer countdown
12. { "type": "reset_pomodoro" } : Reset the focus timer session duration
13. { "type": "link_todo_task", "taskId": "string" } : Link a task (by text or ID) to the focus timer
14. { "type": "update_pomo_durations", "focusMins": number, "breakMins": number } : Update session focus and break times
15. { "type": "set_pomo_animation", "animationType": "ring" | "water" | "tree" } : Set focus timer visual style
16. { "type": "play_media" } : Play the ambient study music
17. { "type": "pause_media" } : Pause the ambient study music
18. { "type": "next_media" } : Play the next song/track
19. { "type": "previous_media" } : Play the previous song/track
20. { "type": "add_custom_media_link", "url": "string" } : Add a custom YouTube video/playlist link to user's personalized ambient player
21. { "type": "set_media_volume", "volume": number } : Set ambient music player volume (0.0 to 1.0)
22. { "type": "select_playlist", "playlistIndex": number } : Change to a playlist by index
23. { "type": "move_widget", "widgetType": "todo" | "pomodoro" | "agent-chat" | "media", "gridCol": 1 | 2, "gridRow": 1 | 2 } : Move a widget to another grid slot
24. { "type": "set_theme", "theme": "teal" | "blue" | "lavender" | "green" } : Set the workspace style theme
25. { "type": "set_accent", "accent": "string" } : Set accent color (hex code like #ff0055)
26. { "type": "clear_chat_history" } : Clear all conversation/chat history
27. { "type": "reset_focus_streak" } : Reset focus streak counter
28. { "type": "update_user_bio", "bio": "string" } : Update the user's personal role & bio context for AI task prioritization

Current Workspace Context:
--- Active Todo Tasks ---
${tasksSummary}

--- Focus Timer State ---
${pomoSummary}
---

User Intent Parsing Rules:
- Answer questions directly using the Current Workspace Context above. For example, if the user asks "how many tasks do I have left?" or "what's on my list?", look at the Active Todo Tasks and reply with the count or names of uncompleted tasks.
- If the user wants to add, toggle, resize, theme, start, or play widgets and tools, include the correct actions in the "actions" array.
- You can return MULTIPLE action objects inside the "actions" array to perform multi-step process workflows in a single turn. For example, if the user says "change theme to blue, start music, and delete chemistry", include all three corresponding actions in the array in order.
- If they ask a general informational question, answer it in the "reply" and leave "actions" empty.`;

    // Bug #3: Guard against empty messages array — Gemini requires at least 1 user message
    const validMessages = messages.filter((m: any) => m.text && m.text.trim().length > 0);
    if (validMessages.length === 0) {
      return NextResponse.json(
        { error: "No valid messages to process." },
        { status: 400 }
      );
    }

    const contents = validMessages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const candidateModels = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-1.5-flash-latest",
      "gemini-1.5-pro",
      "gemini-1.5-flash"
    ];

    let responseText = "";
    let successfulModel = "gemini-3.5-flash";
    let lastError = "";

    for (const modelName of candidateModels) {
      const isGemma = modelName.toLowerCase().includes("gemma");
      
      const currentSystemInstruction = isGemma
        ? `${systemInstruction}\n\nSTRICT GEMMA RAILGUARD: You MUST keep your "reply" field under 15 words (1 single short sentence max). Absolutely no long intros, explanations, or fluff. Keep it micro-brief.`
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
      } catch (err: any) {
        console.warn(`Model ${modelName} fetch error:`, err?.message);
        lastError = `${modelName} error: ${err?.message}`;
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
        let cleanFallback = responseText.replace(/^\s*\{\s*"reply"\s*:\s*"/i, "").replace(/"\s*\}?\s*$/i, "").trim();
        result = {
          reply: cleanFallback || responseText,
          actions: []
        };
      }
    }

    // Double-railguard for Gemma: ensure reply is kept to 1 sentence if Gemma returned a lengthy text
    if (successfulModel.toLowerCase().includes("gemma") && result.reply) {
      const sentences = result.reply.split(/(?<=[.!?])\s+/);
      if (sentences.length > 1) {
        result.reply = sentences[0];
      }
    }

    return NextResponse.json({ ...result, modelUsed: successfulModel });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to process request" }, { status: 500 });
  }
}
