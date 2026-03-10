import { randomBytes } from "crypto";

/**
 * Generate a unique, human-readable order number.
 * Format: ORD-YYYYMMDD-XXXXXX  (X = uppercase hex)
 * Example: ORD-20260307-A3F9K2
 */
export function generateOrderNumber(): string {
  const now = new Date();
  const date =
    String(now.getFullYear()) +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${date}-${suffix}`;
}
