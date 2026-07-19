/**
 * Generate a simple unique ID for client-side use.
 * Uses crypto.randomUUID() when available, falls back to a timestamp-based approach.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback: timestamp + random
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 10)
}
