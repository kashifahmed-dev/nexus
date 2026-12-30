/**
 * Formats remaining sudo unlock duration from an epoch-ms expiry timestamp.
 * Returns empty string when unlockedUntil is missing or already expired.
 */
export function formatUnlockRemaining(
  unlockedUntil?: number | null,
): string {
  if (typeof unlockedUntil !== "number") return "";
  const diffMs = unlockedUntil - Date.now();
  if (diffMs <= 0) return "";
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m left` : `${hrs}h left`;
}
