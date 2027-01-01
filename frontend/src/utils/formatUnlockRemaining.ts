/**
 * Formats remaining sudo unlock duration from an epoch-ms expiry timestamp.
 * Returns empty string when unlockedUntil is missing or already expired.
 */
export function formatUnlockRemaining(
  unlockedUntil?: number | null,
  now = Date.now(),
): string {
  if (typeof unlockedUntil !== "number") return "";
  const secs = Math.max(0, Math.floor((unlockedUntil - now) / 1000));
  if (secs <= 0) return "";
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m left` : `${hrs}h left`;
  }
  return mins > 0
    ? `${mins}m ${String(remSecs).padStart(2, "0")}s`
    : `${remSecs}s left`;
}
