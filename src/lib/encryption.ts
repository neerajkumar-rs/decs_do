import crypto from "crypto";

const rawSecret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
const ENCRYPTION_KEY = rawSecret || "decdo-aes-256-gcm-secret-key-32b";

if (process.env.NODE_ENV === "production" && !rawSecret) {
  console.error("CRITICAL SECURITY WARNING: API_KEY_ENCRYPTION_SECRET is not set in production environment. Set this variable in your Vercel dashboard.");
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
    // Return empty string on decryption failure (e.g., secret mismatch)
    return "";
  }
}
