import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/auth";
import { decrypt } from "@/lib/encryption";

export const maxDuration = 60;

interface GeminiModel {
  name?: string;
  displayName?: string;
  description?: string;
  supportedGenerationMethods?: string[];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await getAuthenticatedUser(request);
    let apiKey = "";

    if (user) {
      const token = request.headers.get("Authorization")?.split(" ")[1];
      const supabase = getSupabaseServerClient(token);
      const { data, error } = await supabase
        .from("user_profiles")
        .select("gemini_key")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        return NextResponse.json({ error: "Could not load your saved API key." }, { status: 500 });
      }
      apiKey = data?.gemini_key ? decrypt(data.gemini_key) ?? "" : "";
    } else if (typeof body?.clientApiKey === "string") {
      // Demo keys are session-only in the browser and are used only for this request.
      apiKey = body.clientApiKey.trim();
    }

    if (!apiKey) {
      return NextResponse.json({ error: "Add and save a Gemini API key first." }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(apiKey)}`,
      { method: "GET", cache: "no-store" }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Could not load models. Check that your Gemini API key is valid and try again." },
        { status: response.status === 401 || response.status === 403 ? 400 : 502 }
      );
    }

    const result = await response.json();
    const candidates: GeminiModel[] = (Array.isArray(result?.models) ? result.models : [])
      .filter((model: GeminiModel) =>
        typeof model?.name === "string" &&
        model.name.startsWith("models/") &&
        Array.isArray(model.supportedGenerationMethods) &&
        model.supportedGenerationMethods.includes("generateContent")
      );

    // Check models with a short text-only request. Limit concurrency to reduce
    // the chance that the discovery requests trigger provider rate limits.
    const responded = new Array<boolean>(candidates.length).fill(false);
    let nextIndex = 0;
    const checkNextModel = async () => {
      while (true) {
        const index = nextIndex++;
        if (index >= candidates.length) return;
        const model = candidates[index];
        try {
          const testResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/${model.name}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: "Reply with the single word OK." }] }],
                generationConfig: { maxOutputTokens: 8, temperature: 0 },
              }),
              signal: AbortSignal.timeout(10000),
            }
          );
          if (!testResponse.ok) continue;

          const testResult = await testResponse.json();
          const answer = testResult?.candidates?.[0]?.content?.parts
            ?.map((part: { text?: unknown }) => typeof part.text === "string" ? part.text : "")
            .join("")
            .trim();
          responded[index] = Boolean(answer);
        } catch {
          // A model that times out or rejects the tiny text request is omitted.
        }
      }
    };

    const workerCount = Math.min(3, candidates.length);
    await Promise.all(Array.from({ length: workerCount }, () => checkNextModel()));

    const models = candidates
      .filter((_model, index) => responded[index])
      .map((model) => ({
        id: model.name!.slice("models/".length),
        name: typeof model.displayName === "string" && model.displayName.trim()
          ? model.displayName.trim()
          : model.name!.slice("models/".length),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ models, testedCount: candidates.length });
  } catch {
    return NextResponse.json({ error: "Could not load available Gemini models." }, { status: 500 });
  }
}
