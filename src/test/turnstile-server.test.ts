import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  bookingVerificationSettings,
  verifyBookingChallenge,
} from "@/lib/turnstile.server";

const { env } = vi.hoisted(() => ({
  env: {
    TURNSTILE_SITE_KEY: "test-public-key",
    TURNSTILE_SECRET_KEY: "mock-secret",
  },
}));
const hostname = "test.spojrzenie-i-gest.pl";
const valid = { success: true, hostname, action: "booking" };
vi.mock("cloudflare:workers", () => ({ env }));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://test.spojrzenie-i-gest.pl/"),
}));

const siteverify = vi.fn();
beforeEach(() => {
  env.TURNSTILE_SITE_KEY = "test-public-key";
  env.TURNSTILE_SECRET_KEY = "mock-secret";
  vi.stubEnv("DEV", false);
  vi.stubGlobal("fetch", siteverify.mockReset());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("checks Siteverify before accepting the booking token", async () => {
  siteverify.mockResolvedValueOnce(Response.json(valid));

  await expect(verifyBookingChallenge("test-token")).resolves.toBe(true);
  expect(siteverify).toHaveBeenCalledWith(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    expect.objectContaining({ method: "POST" }),
  );
  expect(Object.fromEntries(siteverify.mock.calls[0]![1].body)).toEqual({
    secret: "mock-secret",
    response: "test-token",
  });
  await expect(bookingVerificationSettings()).resolves.toEqual({
    required: true,
    siteKey: "test-public-key",
  });
});

it.each([
  { success: false },
  { ...valid, hostname: "www.spojrzenie-i-gest.pl" },
  { ...valid, action: "contact" },
])(
  "rejects a response outside the booking verification scope",
  async (payload) => {
    siteverify.mockResolvedValueOnce(Response.json(payload));
    await expect(verifyBookingChallenge("test-token")).resolves.toBe(false);
  },
);

it("rejects missing credentials, a missing token, and network failures", async () => {
  await expect(verifyBookingChallenge(undefined)).resolves.toBe(false);
  env.TURNSTILE_SECRET_KEY = "";
  await expect(verifyBookingChallenge("test-token")).resolves.toBe(false);
  await expect(bookingVerificationSettings()).resolves.toEqual({
    required: true,
    siteKey: null,
  });
  expect(siteverify).not.toHaveBeenCalled();

  env.TURNSTILE_SECRET_KEY = "mock-secret";
  siteverify.mockRejectedValueOnce(new Error("network unavailable"));
  await expect(verifyBookingChallenge("test-token")).resolves.toBe(false);
});
