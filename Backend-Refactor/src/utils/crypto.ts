import crypto from "crypto";
import { env } from "../../configs/env.config.js";

// 1. Validate that the secret pepper exists on server startup
const SECRET_PEPPER = env.PEPPER_SECRET;

if (!SECRET_PEPPER) {
  throw new Error(
    "CRITICAL: SECRET_PEPPER is missing in environment variables.",
  );
}

// 2. Convert your custom secret string into a guaranteed 32-byte key
const KEY: Buffer = crypto.createHash("sha256").update(SECRET_PEPPER).digest();

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // Standard 12-byte IV for GCM
const AUTH_TAG_LENGTH = 16; // Standard 16-byte authentication tag

/**
 * Encrypts a plain image URL into a tamper-proof Base64 string.
 */
export const encryptUrl = (plainUrl: string): string => {
  if (!plainUrl) return plainUrl;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainUrl, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  // Bundle: [12-byte IV] + [16-byte AuthTag] + [Encrypted URL]
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
};

/**
 * Decrypts a Base64 string from the database back into the original URL.
 */
export function decryptUrl(encryptedBase64: string): string {
  if (!encryptedBase64) return encryptedBase64;

  try {
    const data = Buffer.from(encryptedBase64, "base64");

    // Slice the three compartments back out using their fixed byte sizes
    const iv = data.subarray(0, IV_LENGTH);
    const authTag = data.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const encryptedText = data.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encryptedText),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    throw new Error(
      "Failed to decrypt URL: Data may be tampered with or key is invalid.",
    );
  }
}
