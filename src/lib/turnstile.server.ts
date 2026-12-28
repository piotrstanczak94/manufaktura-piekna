import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { bookingTurnstileAction } from "./turnstile";

const verificationResult = z.object({
  success: z.literal(true),
  hostname: z.string(),
  action: z.string(),
});

export async function bookingVerificationSettings() {
  if (import.meta.env.DEV) return { required: false, siteKey: null };
  const { env } = await import("cloudflare:workers");
  return {
    required: true,
    siteKey: env.TURNSTILE_SECRET_KEY?.trim()
      ? env.TURNSTILE_SITE_KEY?.trim() || null
      : null,
  };
}

export async function verifyBookingChallenge(token: string | undefined) {
  if (import.meta.env.DEV) return true;
  if (!token) return false;

  const { env } = await import("cloudflare:workers");
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret || !env.TURNSTILE_SITE_KEY?.trim()) return false;
  const expectedHostname = new URL(getRequest().url).hostname;

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        signal: AbortSignal.timeout(5_000),
      },
    );
    if (!response.ok) return false;

    const result = verificationResult.safeParse(await response.json());
    return (
      result.success &&
      result.data.hostname === expectedHostname &&
      result.data.action === bookingTurnstileAction
    );
  } catch {
    return false;
  }
}
