import crypto from "crypto";

const rawSecret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
const ENCRYPTION_KEY = rawSecret || "decdo-aes-256-gcm-secret-key-32b";

if (process.env.NODE_ENV === "production" && !rawSecret) {
  console.error("CRITICAL SECURITY WARNING: API_KEY_ENCRYPTION_SECRET is not set in production environment. Set this variable in your Vercel dashboard.");
}

// Derive key using a given salt — kept in a helper so we can try multiple salts during migration
function deriveKey(salt: string): Buffer {
  return crypto.scryptSync(ENCRYPTION_KEY, salt, 32);
}

export function encrypt(text: string): string {
  if (!text) return "";
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", deriveKey("decdo-salt-v1"), iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    // v1: prefix version tag so future key rotations can be detected
    return `v1:${iv.toString("hex")}:${encrypted}`;
  } catch (err) {
    console.error("Encryption failed:", err);
    return "";
  }
}

function tryDecrypt(ciphertext: string, salt: string): string | null {
  try {
    const colonIndex = ciphertext.indexOf(":");
    if (colonIndex === -1) return null;
    const iv = Buffer.from(ciphertext.slice(0, colonIndex), "hex");
    const encryptedText = ciphertext.slice(colonIndex + 1);
    if (iv.length !== 16) return null;
    const decipher = crypto.createDecipheriv("aes-256-cbc", deriveKey(salt), iv);
    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted || null;
  } catch {
    return null;
  }
}

/**
 * Returns the decrypted plaintext, or null if all attempts fail.
 * Tries the current salt (v1) first, then falls back to the old salt
 * for backward compatibility with keys saved before the salt migration.
 */
export function decrypt(text: string): string | null {
  if (!text) return null;

  // Strip version prefix if present
  const stripped = text.startsWith("v1:") ? text.slice(3) : text;

  // Try current salt first
  const withNewSalt = tryDecrypt(stripped, "decdo-salt-v1");
  if (withNewSalt) return withNewSalt;

  // Fall back to old salt — handles all keys saved before the salt change
  const withOldSalt = tryDecrypt(stripped, "decdo-salt");
  if (withOldSalt) return withOldSalt;

  // Both failed — genuine decrypt error (wrong API_KEY_ENCRYPTION_SECRET)
  return null;
}
