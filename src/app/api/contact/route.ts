import { Resend } from "resend";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

// Ensure route is dynamic (not prerendered during build)
export const dynamic = "force-dynamic";

// In-memory sliding-window rate limiter per client IP
// Limit: 5 requests per 10 minutes (600,000 ms)
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const ipRequestTimestamps = new Map<string, number[]>();

function checkRateLimit(clientIp: string): boolean {
  const now = Date.now();
  const timestamps = ipRequestTimestamps.get(clientIp) || [];
  
  // Prune expired timestamps
  const validTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  
  if (validTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestTimestamps.set(clientIp, validTimestamps);
    return false; // Rate limit exceeded
  }
  
  validTimestamps.push(now);
  ipRequestTimestamps.set(clientIp, validTimestamps);
  
  // Periodic cleanup if map grows large
  if (ipRequestTimestamps.size > 500) {
    for (const [ip, tsList] of ipRequestTimestamps.entries()) {
      if (tsList.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
        ipRequestTimestamps.delete(ip);
      }
    }
  }
  
  return true;
}

// Strict HTML escaping to prevent HTML/XSS injection into emails
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

// Zod schema for payload validation and boundary enforcement
const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .email("Invalid email address format.")
    .max(254, "Email address is too long."),
  scope: z
    .string()
    .trim()
    .max(100, "Scope description cannot exceed 100 characters.")
    .default("General"),
  message: z
    .string()
    .trim()
    .min(1, "Message is required.")
    .max(5000, "Message cannot exceed 5000 characters."),
  _honey: z.string().max(0, "Invalid submission.").optional(),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Enforce payload size limit (max 16KB)
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > 16384) {
      return NextResponse.json(
        { error: "Payload too large. Maximum allowed size is 16KB." },
        { status: 413 }
      );
    }

    // 2. Client IP identification & Rate Limiting
    const forwardedFor = req.headers.get("x-forwarded-for");
    const realIp = req.headers.get("x-real-ip");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : realIp || "unknown-ip";

    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a few minutes before trying again." },
        {
          status: 429,
          headers: {
            "Retry-After": "600",
          },
        }
      );
    }

    // 3. Parse and validate JSON payload
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON format." },
        { status: 400 }
      );
    }

    const parseResult = contactSchema.safeParse(rawBody);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0]?.message || "Validation failed.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { name, email, scope, message, _honey } = parseResult.data;

    // 4. Honeypot check (bot prevention)
    if (_honey && _honey.length > 0) {
      // Silently discard spam without providing feedback to bot
      return NextResponse.json({ success: true });
    }

    // 5. Check API key configuration (fail-closed)
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("Contact service unavailable: RESEND_API_KEY is not configured.");
      return NextResponse.json(
        { error: "Contact gateway is currently unavailable. Please reach out directly." },
        { status: 503 }
      );
    }

    const toEmail = process.env.CONTACT_TO_EMAIL || "ahlul.firdaus@gmail.com";
    const fromEmail = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";
    const enableAutoReply = process.env.ENABLE_AUTO_REPLY === "true";

    // 6. Escape all inputs before constructing email HTML
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeScope = escapeHtml(scope || "General");
    const safeMessage = escapeHtml(message);

    // 7. Initialize Resend
    const resend = new Resend(apiKey);

    // 8. Dispatch notification to the portfolio owner
    const notifyResult = await resend.emails.send({
      from: `Portfolio Contact <${fromEmail}>`,
      to: toEmail,
      replyTo: email,
      subject: `[Portfolio Inquiry] New ${safeScope} project from ${safeName}`,
      text: `New Project Inquiry\n\nName: ${name}\nEmail: ${email}\nScope: ${scope}\n\nProject Brief:\n${message}\n\nReply directly to this email to respond to ${name}.`,
      html: `
        <div style="font-family: monospace; background: #0A0A0A; color: #F7F4EF; padding: 32px; border-radius: 12px; max-width: 600px;">
          <h2 style="color: #C5A880; margin-bottom: 4px;">New Project Inquiry</h2>
          <p style="color: #666; font-size: 12px; margin-top: 0;">Received from ahlulfirdaus.com portfolio</p>
          <hr style="border-color: #1C1C1E; margin: 24px 0;" />
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px 0; color: #888; width: 120px;">Name</td><td style="color: #F7F4EF; font-weight: bold;">${safeName}</td></tr>
            <tr><td style="padding: 8px 0; color: #888;">Email</td><td style="color: #C5A880;"><a href="mailto:${safeEmail}" style="color: #C5A880;">${safeEmail}</a></td></tr>
            <tr><td style="padding: 8px 0; color: #888;">Scope</td><td style="color: #F7F4EF;">${safeScope}</td></tr>
          </table>
          <hr style="border-color: #1C1C1E; margin: 24px 0;" />
          <h3 style="color: #888; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px;">Project Brief</h3>
          <p style="color: #DFD9CE; line-height: 1.7; white-space: pre-wrap;">${safeMessage}</p>
          <hr style="border-color: #1C1C1E; margin: 24px 0;" />
          <p style="color: #555; font-size: 11px;">Reply directly to this email to respond to ${safeName}.</p>
        </div>
      `,
    });

    if (notifyResult.error) {
      console.error("Resend provider error dispatching inquiry notification (code:", notifyResult.error.name, ")");
      return NextResponse.json(
        { error: "Failed to dispatch message. Please try again later or reach out directly." },
        { status: 502 }
      );
    }

    // 9. Optional confirmation auto-reply: only enabled when explicitly configured
    // This prevents the endpoint from functioning as an unrestricted email relay
    if (enableAutoReply) {
      try {
        await resend.emails.send({
          from: `Ahlul Firdaus <${fromEmail}>`,
          to: email,
          subject: `Your inquiry has been received — Ahlul Firdaus Systems`,
          text: `Inquiry Received, ${name}.\n\nThank you for reaching out. I've received your project inquiry for ${scope} and will review your specifications.\n\nYou can expect a direct response within 24 operational hours.\n\n— Ahlul Firdaus\nOperational Systems Builder\nhttps://www.ahlulfirdaus.com`,
          html: `
            <div style="font-family: monospace; background: #0A0A0A; color: #F7F4EF; padding: 32px; border-radius: 12px; max-width: 600px;">
              <h2 style="color: #C5A880; margin-bottom: 4px;">Inquiry Received, ${safeName}.</h2>
              <p style="color: #888; font-size: 13px; line-height: 1.7;">
                Thank you for reaching out. I've received your project inquiry for <strong style="color: #F7F4EF;">${safeScope}</strong> and will review your specifications.
              </p>
              <p style="color: #888; font-size: 13px; line-height: 1.7;">
                You can expect a direct response within <strong style="color: #C5A880;">24 operational hours</strong> with a tailored proposal or follow-up questions.
              </p>
              <hr style="border-color: #1C1C1E; margin: 24px 0;" />
              <p style="color: #555; font-size: 11px; line-height: 1.6;">
                — Ahlul Firdaus<br/>
                Operational Systems Builder<br/>
                Batam (GMT+7) · <a href="https://www.ahlulfirdaus.com" style="color: #C5A880;">www.ahlulfirdaus.com</a>
              </p>
            </div>
          `,
        });
      } catch {
        // Auto-reply failure is non-fatal to the inquiry submission
        console.warn("Auto-reply transmission skipped or failed.");
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact route unexpected exception:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json(
      { error: "Failed to process inquiry. Please try again later." },
      { status: 500 }
    );
  }
}
