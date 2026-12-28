import { beforeEach, expect, it, vi } from "vitest";
import { submitBooking } from "@/lib/forms.functions";

const { book, notify, verify } = vi.hoisted(() => ({
  book: vi.fn(),
  notify: vi.fn(),
  verify: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    handler: vi.fn(),
    validator: (validate: (value: unknown) => unknown) => ({
      handler:
        (handler: (input: { data: unknown }) => unknown) =>
        async ({ data }: { data: unknown }) =>
          handler({ data: validate(data) }),
    }),
  }),
}));
vi.mock("@/lib/turnstile.server", () => ({ verifyBookingChallenge: verify }));
vi.mock("@/lib/database.server", () => ({
  connect: async () => ({ data: { book } }),
}));
vi.mock("@/lib/booking-mail.server", () => ({
  bookingMailer: async () => ({ waitUntil: vi.fn() }),
  notifyStylist: notify,
}));

const input = {
  slotId: "30000000-0000-4000-8000-000000000001",
  name: "Modelka Testowa",
  phone: "+48 111 111 111",
  email: "modelka@example.invalid",
  service: "Manicure hybrydowy",
  location: "studio" as const,
  adult: true as const,
  consentPhotos: false,
  website: "",
  turnstileToken: "booking-test-token",
};

beforeEach(() => {
  vi.resetAllMocks();
  verify.mockResolvedValue(true);
  notify.mockResolvedValue("sent");
  book.mockResolvedValue("40000000-0000-4000-8000-000000000001");
});

it("stores the validated request before notifying the stylist", async () => {
  await expect(submitBooking({ data: input })).resolves.toEqual({ ok: true });
  expect(book).toHaveBeenCalledWith(
    expect.objectContaining({ consentPhotos: false }),
    true,
  );
  expect(verify).toHaveBeenCalledWith(input.turnstileToken);
  expect(verify.mock.invocationCallOrder[0]).toBeLessThan(
    book.mock.invocationCallOrder[0]!,
  );
  expect(book.mock.calls[0]?.[0]).not.toHaveProperty("turnstileToken");
  expect(book.mock.invocationCallOrder[0]).toBeLessThan(
    notify.mock.invocationCallOrder[0]!,
  );
});

it("rejects unsuccessful verification before saving or sending notifications", async () => {
  verify.mockResolvedValue(false);
  await expect(submitBooking({ data: input })).resolves.toEqual({
    ok: false,
    reason: "verification",
  });
  expect(book).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

it("does not send an email when the shared database limit rejects the request", async () => {
  book.mockResolvedValue(null);
  await expect(submitBooking({ data: input })).resolves.toEqual({ ok: false });
  expect(notify).not.toHaveBeenCalled();
});

it("accepts existing identifiers with a non-RFC UUID variant", async () => {
  const slotId = "30000000-0000-4000-0000-000000000001";
  await expect(submitBooking({ data: { ...input, slotId } })).resolves.toEqual({
    ok: true,
  });
  expect(book).toHaveBeenCalledWith(expect.objectContaining({ slotId }), true);
});

it.each([
  { service: "Nieobsługiwana usługa" },
  { adult: false },
  { location: "mobile", area: " " },
  { website: "spam" },
])(
  "rejects invalid data before booking or notification: %o",
  async (change) => {
    const callWithUntrustedInput = submitBooking as (request: {
      data: unknown;
    }) => Promise<unknown>;
    await expect(
      callWithUntrustedInput({ data: { ...input, ...change } }),
    ).rejects.toThrow();
    expect(book).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  },
);
