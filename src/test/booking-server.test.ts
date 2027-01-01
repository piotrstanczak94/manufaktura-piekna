import { beforeEach, expect, it, vi } from "vitest";
import { travelPlaces } from "@/content/travelPlaces";
import { travelAddress } from "@/lib/travelAddress";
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

const address = {
  municipality: "Komorniki",
  city: "Plewiska",
  street: "Testowa",
  house: "12A",
  apartment: "8",
  postalCode: "62264",
};
it("accepts every listed locality in Poznań and all 11 adjacent municipalities", () => {
  expect(travelPlaces.map((p) => p.municipality).sort()).toEqual(
    [
      "Poznań",
      "Luboń",
      "Czerwonak",
      "Dopiewo",
      "Kleszczewo",
      "Komorniki",
      "Kórnik",
      "Mosina",
      "Rokietnica",
      "Suchy Las",
      "Swarzędz",
      "Tarnowo Podgórne",
    ].sort(),
  );
  for (const { municipality, cities } of travelPlaces) {
    expect(cities.length).toBeGreaterThan(0);
    expect(new Set(cities).size).toBe(cities.length);
    for (const city of cities) {
      expect(
        travelAddress.safeParse({ ...address, municipality, city }).success,
      ).toBe(true);
    }
  }
});

it("saves the validated address only for home visits", async () => {
  await submitBooking({ data: { ...input, location: "mobile", address } });
  expect(book.mock.calls[0]![0].area).toBe(
    "Testowa 12A m. 8, 62-264 Plewiska (gm. Komorniki)",
  );
  expect(book.mock.calls[0]![0]).not.toHaveProperty("address");
  await submitBooking({
    data: {
      ...input,
      location: "mobile",
      address: {
        ...address,
        municipality: "Poznań",
        city: "Poznań",
        postalCode: "60-001",
        apartment: "",
      },
    },
  });
  expect(book.mock.calls[1]![0].area).toBe("Testowa 12A, 60-001 Poznań");
  await submitBooking({ data: { ...input, address } });
  expect(book.mock.calls[2]![0].area).toBeUndefined();
  expect(book.mock.calls[2]![0]).not.toHaveProperty("address");
});

it.each([
  ...[
    { city: "Warszawa" },
    { city: "Luboń" },
    { municipality: "Puszczykowo", city: "Puszczykowo" },
    { street: " " },
    { street: "X".repeat(70) },
    { house: "" },
    { house: "abc" },
    { apartment: "!" },
    { postalCode: "60-00" },
  ].map((change) => ({
    location: "mobile",
    address: { ...address, ...change },
  })),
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
