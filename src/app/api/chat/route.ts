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

    const { messages, query, todoTasks = [], pomodoroState } = await request.json();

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
        decryptedDbKey = decrypt(data.gemini_key);
      }
    } catch (e) {
      console.warn("Could not retrieve secure profile key for chat:", e);
    }

    // Only use DB key or server env key — never trust a client-supplied key
    const actualKey = decryptedDbKey || process.env.GEMINI_API_KEY;
    if (!actualKey) {
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please configure it in the Control Center drawer." },
        { status: 400 }
      );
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
9. { "type": "start_pomodoro" } : Start the focus timer countdown
10. { "type": "pause_pomodoro" } : Pause the focus timer countdown
11. { "type": "reset_pomodoro" } : Reset the focus timer session duration
12. { "type": "link_todo_task", "taskId": "string" } : Link a task (by text or ID) to the focus timer
13. { "type": "update_pomo_durations", "focusMins": number, "breakMins": number } : Update session focus and break times
14. { "type": "set_pomo_animation", "animationType": "ring" | "water" | "tree" } : Set focus timer visual style
15. { "type": "play_media" } : Play the ambient study music
16. { "type": "pause_media" } : Pause the ambient study music
17. { "type": "next_media" } : Play the next song/track
18. { "type": "previous_media" } : Play the previous song/track
19. { "type": "select_playlist", "playlistIndex": number } : Change to a playlist by index (0: Lofi Study, 1: Deep Focus, 2: Synthwave, 3: Rainy Day, 4: Classical Focus, 5: Cafe Background)
20. { "type": "move_widget", "widgetType": "todo" | "pomodoro" | "agent-chat" | "media", "gridCol": 1 | 2, "gridRow": 1 | 2 } : Move a widget to another grid slot (use "media" for Ambient Player)
21. { "type": "set_theme", "theme": "teal" | "blue" | "lavender" | "green" } : Set the workspace style theme
22. { "type": "set_accent", "accent": "string" } : Set accent color (hex code like #ff0055)
23. { "type": "clear_chat_history" } : Clear all conversation/chat history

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

    // Map message history to Gemini contents structure
    // Ensure we filter out any message that has an empty text (e.g. while generating/typing)
    const validMessages = messages.filter((m: any) => m.text && m.text.trim().length > 0);
    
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
