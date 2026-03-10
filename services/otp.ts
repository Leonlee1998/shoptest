import type { OtpType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOtpCode, getOtpExpiry } from "@/utils/otp";
import { sendOtpEmail } from "@/services/email";

const RATE_LIMIT_MS = 60_000; // 1 minute between resends
const MAX_ATTEMPTS = 5;

// ─────────────────────────────────────────────
// Custom errors
// ─────────────────────────────────────────────

export class RateLimitError extends Error {
  constructor(message = "Please wait before requesting another OTP.") {
    super(message);
    this.name = "RateLimitError";
  }
}

export class OtpMaxAttemptsError extends Error {
  constructor(message = "Too many failed attempts. Please request a new OTP.") {
    super(message);
    this.name = "OtpMaxAttemptsError";
  }
}

// ─────────────────────────────────────────────
// Create and send OTP
// ─────────────────────────────────────────────

export async function createAndSendOtp(email: string, type: OtpType): Promise<void> {
  // Rate-limit: reject if an OTP was sent within the last minute
  const recent = await prisma.otp.findFirst({
    where: {
      email,
      type,
      createdAt: { gt: new Date(Date.now() - RATE_LIMIT_MS) }
    }
  });

  if (recent) throw new RateLimitError();

  // Invalidate all previous OTPs of same type for this email
  await prisma.otp.deleteMany({ where: { email, type } });

  const code = generateOtpCode(6);
  const expiresAt = getOtpExpiry(15);

  await prisma.otp.create({ data: { email, code, type, expiresAt } });

  await sendOtpEmail(email, code, type as "EMAIL_VERIFY" | "RESET_PASSWORD");
}

// ─────────────────────────────────────────────
// Verify OTP
// ─────────────────────────────────────────────

export async function verifyOtp(email: string, code: string, type: OtpType): Promise<boolean> {
  const otp = await prisma.otp.findFirst({
    where: {
      email,
      type,
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: "desc" }
  });

  if (!otp) return false;

  // Guard: too many wrong attempts
  if (otp.attempts >= MAX_ATTEMPTS) {
    await prisma.otp.delete({ where: { id: otp.id } });
    throw new OtpMaxAttemptsError();
  }

  // Always increment attempt counter before comparing (prevents timing exploits)
  await prisma.otp.update({
    where: { id: otp.id },
    data: { attempts: { increment: 1 } }
  });

  if (otp.code !== code) return false;

  // Mark as consumed
  await prisma.otp.update({
    where: { id: otp.id },
    data: { usedAt: new Date() }
  });

  return true;
}
