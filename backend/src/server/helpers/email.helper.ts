/**
 * Official Google Gmail Username specification:
 * - 6 to 30 characters before domain
 * - Only alphanumeric characters (a-z, 0-9) and periods (.)
 * - Period cannot be at the start or end, and cannot be consecutive (..)
 * - Disallows plus signs (+) to prevent multi-accounting / alias abuse
 * - Disallows special symbols ($%#&* etc.) to prevent SMTP bounces
 */
export const GMAIL_REGEX =
  /^[a-zA-Z0-9](\.?[a-zA-Z0-9]){5,29}@(gmail\.com|googlemail\.com)$/;

export const isValidGmail = (email: string): boolean => {
  if (!email || typeof email !== "string") return false;
  return GMAIL_REGEX.test(email.trim().toLowerCase());
};
