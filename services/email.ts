import { env } from "@/utils/env";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

async function sendEmail(opts: SendEmailOptions): Promise<void> {
  if (!env.RESEND_API_KEY) {
    // Development fallback: print to console instead of sending
    console.log("\n── [DEV EMAIL] ─────────────────────────────────");
    console.log(`  To:      ${opts.to}`);
    console.log(`  Subject: ${opts.subject}`);
    console.log(`  Body:    ${opts.text ?? "(html)"}`);
    console.log("────────────────────────────────────────────────\n");
    return;
  }

  const { Resend } = await import("resend");
  const resend = new Resend(env.RESEND_API_KEY);
  const from = env.RESEND_FROM_EMAIL ?? "noreply@shoptest.com";

  const { error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text
  });

  if (error) {
    console.error("[email] Resend error:", error);
    throw new Error("Failed to send email");
  }
}

export async function sendOtpEmail(
  to: string,
  code: string,
  type: "EMAIL_VERIFY" | "RESET_PASSWORD"
): Promise<void> {
  const isVerify = type === "EMAIL_VERIFY";
  const subject = isVerify ? "Verify your email – Shoptest" : "Reset your password – Shoptest";
  const action = isVerify ? "verify your email address" : "reset your password";

  const html = `
    <div style="font-family:ui-sans-serif,sans-serif;max-width:480px;margin:0 auto;padding:2rem">
      <h2 style="margin:0 0 1rem;color:#0f172a;font-size:1.5rem">Your verification code</h2>
      <p style="color:#475569;margin:0 0 1.5rem">
        Use the code below to ${action}. It expires in <strong>15 minutes</strong>.
      </p>
      <div style="font-size:2.25rem;font-weight:700;letter-spacing:0.6rem;color:#0f172a;
                  background:#f1f5f9;padding:1.25rem 1.5rem;border-radius:10px;
                  text-align:center;margin-bottom:1.5rem;border:1px solid #e2e8f0">
        ${code}
      </div>
      <p style="color:#94a3b8;font-size:0.8125rem;margin:0">
        If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `;

  await sendEmail({
    to,
    subject,
    html,
    text: `Your OTP code: ${code}. Valid for 15 minutes.`
  });
}
