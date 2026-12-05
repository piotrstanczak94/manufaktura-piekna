import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Booking } from "@/components/site/Booking";

const { fetchSlots, send } = vi.hoisted(() => ({ fetchSlots: vi.fn(), send: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ gt: () => ({ order: fetchSlots }) }) }) }),
  },
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => send }));
vi.mock("@/lib/forms.functions", () => ({ submitBooking: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: string }) => <a href="/polityka-prywatnosci">{children}</a>,
}));
vi.mock("@/components/site/primitives", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Section: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
  SectionHeading: ({ title }: { title: string }) => <h2>{title}</h2>,
}));

it("shows a retry on failure and shows no availability only after a successful empty response", async () => {
  fetchSlots.mockResolvedValueOnce({ error: new Error("Offline") });
  fetchSlots.mockResolvedValueOnce({ data: [], error: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={client}><Booking /></QueryClientProvider>);

  try {
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie udało się wczytać terminów.");
    expect(screen.queryByText(/Aktualnie brak wolnych terminów/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await screen.findByText(/Aktualnie brak wolnych terminów/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zapytaj o kolejny termin" })).toHaveAttribute("href", "#formularz-kontaktowy");
    expect(screen.queryByLabelText("E-mail *")).toBeNull();
    expect(fetchSlots).toHaveBeenCalledTimes(2);
  } finally {
    view.unmount();
    client.clear();
  }
});

it("reveals the form after choosing a time and summarizes the submitted request", async () => {
  fetchSlots.mockResolvedValue({ data: [{ id: "slot", starts_at: "2030-12-10T16:00:00Z" }], error: null });
  send.mockResolvedValue({ ok: true });
  const client = new QueryClient();
  const view = render(<QueryClientProvider client={client}><Booking /></QueryClientProvider>);
  try {
    const time = await screen.findByRole("group", { name: "Godzina" });
    expect(screen.queryByLabelText("E-mail *")).toBeNull();
    fireEvent.click(time.querySelector("button")!);
    fireEvent.change(screen.getByLabelText("E-mail *"), { target: { value: "modelka@example.com" } });
    fireEvent.change(screen.getByLabelText("Usługa *"), { target: { value: "Manicure hybrydowy" } });
    fireEvent.submit(screen.getByLabelText("Usługa *").closest("form")!);
    const receipt = await screen.findByRole("status");
    expect(receipt).toHaveTextContent("Manicure hybrydowy");
    expect(receipt).toHaveTextContent("17:00");
    expect(receipt).toHaveTextContent("modelka@example.com");
  } finally {
    view.unmount();
    client.clear();
  }
});
