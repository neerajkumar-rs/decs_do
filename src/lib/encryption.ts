import crypto from "crypto";

const rawSecret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();

function deriveKey(): Buffer {
  if (!rawSecret) {
    throw new Error("API_KEY_ENCRYPTION_SECRET must be configured before saving an API key.");
  }
  return crypto.scryptSync(rawSecret, "decdo-salt-v1", 32);
}

export function encrypt(text: string): string {
  if (!text) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return `v2:${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Returns the decrypted plaintext, or null on failure.
 * Reads authenticated v2 values and legacy v1 CBC values written by older releases.
 */
export function decrypt(text: string): string | null {
  if (!text || !rawSecret) return null;
  try {
    const parts = text.split(":");
    if (parts[0] === "v2" && parts.length === 4) {
      const [, ivHex, tagHex, encryptedHex] = parts;
      const iv = Buffer.from(ivHex, "hex");
      const tag = Buffer.from(tagHex, "hex");
      if (iv.length !== 12 || tag.length !== 16 || !encryptedHex || encryptedHex.length % 2 !== 0) return null;
      const decipher = crypto.createDecipheriv("aes-256-gcm", deriveKey(), iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, "hex")),
        decipher.final(),
      ]).toString("utf8") || null;
    }

    // Backwards-compatible reader for existing v1 AES-CBC ciphertext.
    const stripped = text.startsWith("v1:") ? text.slice(3) : text;
    const colonIndex = stripped.indexOf(":");
    if (colonIndex === -1) return null;
    const iv = Buffer.from(stripped.slice(0, colonIndex), "hex");
    const encryptedText = stripped.slice(colonIndex + 1);
    if (iv.length !== 16 || !encryptedText || encryptedText.length % 2 !== 0) return null;
    const decipher = crypto.createDecipheriv("aes-256-cbc", deriveKey(), iv);
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedText, "hex")),
      decipher.final(),
    ]).toString("utf8") || null;
  } catch {
    return null;
  }
}
