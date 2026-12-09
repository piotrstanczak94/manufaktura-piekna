import { beforeEach, expect, it, vi } from "vitest";
import { submitBooking } from "@/lib/forms.functions";

const { rpc, notify } = vi.hoisted(() => ({ rpc: vi.fn(), notify: vi.fn() }));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    validator: (validate: (value: unknown) => unknown) => ({
      handler: (handler: (input: { data: unknown }) => unknown) =>
        async ({ data }: { data: unknown }) => handler({ data: validate(data) }),
    }),
  }),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc, from: () => ({ update: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }) }) } }));
vi.mock("@/lib/confirmation.server", () => ({ notifyStylistOfNewBooking: notify }));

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
};

beforeEach(() => {
  vi.resetAllMocks();
  notify.mockResolvedValue("sent");
  rpc.mockResolvedValue({ data: "40000000-0000-4000-8000-000000000001", error: null });
});

it("stores the validated request before notifying the stylist", async () => {
  await expect(submitBooking({ data: input })).resolves.toEqual({ ok: true });
  expect(rpc).toHaveBeenCalledWith("submit_booking", expect.objectContaining({ p_consent_photos: false }));
  expect(rpc.mock.invocationCallOrder[0]).toBeLessThan(notify.mock.invocationCallOrder[0]!);
});

it("does not send an email when the shared database limit rejects the request", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  await expect(submitBooking({ data: input })).resolves.toEqual({ ok: false });
  expect(notify).not.toHaveBeenCalled();
});

it("accepts PostgreSQL UUIDs with a non-RFC variant", async () => {
  const slotId = "30000000-0000-4000-0000-000000000001";
  await expect(submitBooking({ data: { ...input, slotId } })).resolves.toEqual({ ok: true });
  expect(rpc).toHaveBeenCalledWith("submit_booking", expect.objectContaining({ p_slot_id: slotId }));
});

it.each([{ service: "Nieobsługiwana usługa" }, { adult: false }, { location: "mobile", area: " " }, { website: "spam" }])(
  "rejects invalid data before booking or notification: %o",
  async (change) => {
    const callWithUntrustedInput = submitBooking as (request: { data: unknown }) => Promise<unknown>;
    await expect(callWithUntrustedInput({ data: { ...input, ...change } })).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  },
);
