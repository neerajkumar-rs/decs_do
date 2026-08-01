import crypto from "crypto";

// Use a 32-byte secret key. In production, this must be set in your Vercel/environment variables.
const ENCRYPTION_KEY = process.env.API_KEY_ENCRYPTION_SECRET || "decdo-aes-256-gcm-secret-key-32b"; // 32 characters fallback

// Warn loudly if running in production with the fallback key — stored keys would be insecure
if (process.env.NODE_ENV === "production" && !process.env.API_KEY_ENCRYPTION_SECRET) {
  console.error("CRITICAL SECURITY WARNING: API_KEY_ENCRYPTION_SECRET is not set in production environment. All stored Gemini API keys are encrypted with an insecure default key. Set this environment variable immediately in your Vercel dashboard.");
}

function getKey(): Buffer {
  // Derive a 32-byte key from the secret
  return crypto.scryptSync(ENCRYPTION_KEY, "decdo-salt", 32);
}

export function encrypt(text: string): string {
  if (!text) return "";
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", getKey(), iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    return `${iv.toString("hex")}:${encrypted}`;
  } catch (err) {
    console.error("Encryption failed:", err);
    return "";
  }
}

export function decrypt(text: string): string {
  if (!text) return "";
  try {
    const parts = text.split(":");
    const iv = Buffer.from(parts.shift() || "", "hex");
    const encryptedText = parts.join(":");
    const decipher = crypto.createDecipheriv("aes-256-cbc", getKey(), iv);
    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    console.error("Decryption failed. Ensure API_KEY_ENCRYPTION_SECRET is identical across local & deployment environment variables:", err);
    return "";
  }
}
