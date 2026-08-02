import crypto from "crypto";

const rawSecret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
const ENCRYPTION_KEY = rawSecret || "decdo-aes-256-gcm-secret-key-32b";

if (process.env.NODE_ENV === "production" && !rawSecret) {
  console.error("CRITICAL SECURITY WARNING: API_KEY_ENCRYPTION_SECRET is not set in production environment. Set this variable in your Vercel dashboard.");
}

function deriveKey(): Buffer {
  return crypto.scryptSync(ENCRYPTION_KEY, "decdo-salt-v1", 32);
}

export function encrypt(text: string): string {
  if (!text) return "";
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", deriveKey(), iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    return `v1:${iv.toString("hex")}:${encrypted}`;
  } catch (err) {
    console.error("Encryption failed:", err);
    return "";
  }
}

/**
 * Returns the decrypted plaintext, or null on failure.
 * Only supports v1 ciphertext (decdo-salt-v1).
 * Old keys (null in DB) require users to re-enter once.
 */
export function decrypt(text: string): string | null {
  if (!text) return null;
  try {
    // Strip v1: version prefix if present
    const stripped = text.startsWith("v1:") ? text.slice(3) : text;
    const colonIndex = stripped.indexOf(":");
    if (colonIndex === -1) return null;
    const iv = Buffer.from(stripped.slice(0, colonIndex), "hex");
    const encryptedText = stripped.slice(colonIndex + 1);
    if (iv.length !== 16) return null;
    const decipher = crypto.createDecipheriv("aes-256-cbc", deriveKey(), iv);
    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted || null;
  } catch {
    return null;
  }
}
