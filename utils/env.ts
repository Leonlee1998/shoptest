import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // ── Required ─────────────────────────────────────────────────────────────
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  NEXT_PUBLIC_BASE_URL: z.string().url().default("http://localhost:3000"),

  // ── Google OAuth (optional) ───────────────────────────────────────────────
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // ── LINE OAuth (optional) ─────────────────────────────────────────────────
  LINE_CLIENT_ID: z.string().optional(),
  LINE_CLIENT_SECRET: z.string().optional(),

  // ── Email / Resend (optional) ─────────────────────────────────────────────
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),

  // ── Cloudflare R2 (optional) ──────────────────────────────────────────────
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_URL: z.string().url().optional(),

  // ── Stripe – Credit Card (optional) ───────────────────────────────────────
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // ── LINE Pay (optional) ───────────────────────────────────────────────────
  LINE_PAY_CHANNEL_ID: z.string().optional(),
  LINE_PAY_CHANNEL_SECRET: z.string().optional(),
  LINE_PAY_ENV: z.enum(["sandbox", "production"]).default("sandbox"),

  // ── ECPay – ATM & Logistics (optional) ───────────────────────────────────
  ECPAY_MERCHANT_ID: z.string().optional(),
  ECPAY_HASH_KEY: z.string().optional(),
  ECPAY_HASH_IV: z.string().optional(),
  ECPAY_ENV: z.enum(["test", "production"]).default("test"),

  // ── ECPay Logistics – Sender Info (optional) ──────────────────────────────
  ECPAY_SENDER_NAME: z.string().optional(),
  ECPAY_SENDER_PHONE: z.string().optional(),
  ECPAY_SENDER_ZIPCODE: z.string().optional(),
  ECPAY_SENDER_ADDRESS: z.string().optional(),

  // ── Typesense Search (optional) ───────────────────────────────────────────
  TYPESENSE_HOST: z.string().optional(),
  TYPESENSE_PORT: z.string().default("443"),
  TYPESENSE_PROTOCOL: z.enum(["http", "https"]).default("https"),
  TYPESENSE_API_KEY: z.string().optional()
});

export const env = envSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  JWT_SECRET: process.env.JWT_SECRET,
  NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  LINE_CLIENT_ID: process.env.LINE_CLIENT_ID,
  LINE_CLIENT_SECRET: process.env.LINE_CLIENT_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
  R2_BUCKET: process.env.R2_BUCKET,
  R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  LINE_PAY_CHANNEL_ID: process.env.LINE_PAY_CHANNEL_ID,
  LINE_PAY_CHANNEL_SECRET: process.env.LINE_PAY_CHANNEL_SECRET,
  LINE_PAY_ENV: process.env.LINE_PAY_ENV as "sandbox" | "production" | undefined,
  ECPAY_MERCHANT_ID: process.env.ECPAY_MERCHANT_ID,
  ECPAY_HASH_KEY: process.env.ECPAY_HASH_KEY,
  ECPAY_HASH_IV: process.env.ECPAY_HASH_IV,
  ECPAY_ENV: process.env.ECPAY_ENV as "test" | "production" | undefined,
  ECPAY_SENDER_NAME: process.env.ECPAY_SENDER_NAME,
  ECPAY_SENDER_PHONE: process.env.ECPAY_SENDER_PHONE,
  ECPAY_SENDER_ZIPCODE: process.env.ECPAY_SENDER_ZIPCODE,
  ECPAY_SENDER_ADDRESS: process.env.ECPAY_SENDER_ADDRESS,
  TYPESENSE_HOST: process.env.TYPESENSE_HOST,
  TYPESENSE_PORT: process.env.TYPESENSE_PORT,
  TYPESENSE_PROTOCOL: process.env.TYPESENSE_PROTOCOL as "http" | "https" | undefined,
  TYPESENSE_API_KEY: process.env.TYPESENSE_API_KEY
});
