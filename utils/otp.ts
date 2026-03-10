import crypto from "crypto";

/** Generate a cryptographically secure numeric OTP string. */
export function generateOtpCode(length = 6): string {
  const max = Math.pow(10, length);
  const code = crypto.randomInt(0, max);
  return code.toString().padStart(length, "0");
}

/** Return a Date that is `minutes` from now. */
export function getOtpExpiry(minutes = 15): Date {
  return new Date(Date.now() + minutes * 60_000);
}
