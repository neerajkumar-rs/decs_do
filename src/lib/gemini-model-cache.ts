export interface GeminiModelOption {
  id: string;
  name: string;
}

function storageFor(isDemo: boolean): Storage {
  return isDemo ? sessionStorage : localStorage;
}

function modelKey(isDemo: boolean, userId: string | null): string | null {
  return isDemo ? "decdo-demo-gemini-model" : userId ? `decdo-gemini-model:${userId}` : null;
}

function listKey(isDemo: boolean, userId: string | null): string | null {
  return isDemo ? "decdo-demo-gemini-models" : userId ? `decdo-gemini-models:${userId}` : null;
}

export function getPreferredGeminiModel(isDemo: boolean, userId: string | null): string | null {
  const key = modelKey(isDemo, userId);
  if (!key) return null;
  const storage = storageFor(isDemo);
  const saved = storage.getItem(key);
  if (saved || isDemo) return saved;

  // Preserve the selection saved by earlier versions of the app.
  const legacy = localStorage.getItem("decdo-gemini-model");
  if (legacy) {
    localStorage.setItem(key, legacy);
    localStorage.removeItem("decdo-gemini-model");
  }
  return legacy;
}

export function savePreferredGeminiModel(isDemo: boolean, userId: string | null, modelId: string): void {
  const key = modelKey(isDemo, userId);
  if (key) storageFor(isDemo).setItem(key, modelId);
}

export function clearPreferredGeminiModel(isDemo: boolean, userId: string | null): void {
  const key = modelKey(isDemo, userId);
  if (key) storageFor(isDemo).removeItem(key);
}

export function getCachedGeminiModels(isDemo: boolean, userId: string | null): GeminiModelOption[] | null {
  const key = listKey(isDemo, userId);
  if (!key) return null;
  try {
    const raw = storageFor(isDemo).getItem(key);
    if (!raw) return null;
    const cache = JSON.parse(raw) as { checkedAt?: unknown; models?: unknown };
    if (typeof cache.checkedAt !== "number" || cache.checkedAt > Date.now()) return null;
    if (!Array.isArray(cache.models)) return null;
    const models = cache.models.filter((model): model is GeminiModelOption =>
      model && typeof model.id === "string" && typeof model.name === "string"
    );
    return models.length ? models : null;
  } catch {
    return null;
  }
}

export function saveCachedGeminiModels(isDemo: boolean, userId: string | null, models: GeminiModelOption[]): void {
  const key = listKey(isDemo, userId);
  if (key) storageFor(isDemo).setItem(key, JSON.stringify({ checkedAt: Date.now(), models }));
}

export function clearCachedGeminiModels(isDemo: boolean, userId: string | null): void {
  const key = listKey(isDemo, userId);
  if (key) storageFor(isDemo).removeItem(key);
}
