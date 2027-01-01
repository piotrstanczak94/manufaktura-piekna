import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Booking } from "@/components/site/Booking";

const { fetchSlots, fetchVerification, send } = vi.hoisted(() => ({
  fetchSlots: vi.fn(),
  fetchVerification: vi.fn(),
  send: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  fetchVerification.mockResolvedValue({
    required: true,
    siteKey: "test-site-key",
  });
});

vi.mock("@tanstack/react-start", () => ({ useServerFn: () => send }));
vi.mock("@/lib/forms.functions", () => ({
  freeSlots: fetchSlots,
  getBookingVerification: fetchVerification,
  submitBooking: vi.fn(),
}));
vi.mock("@/components/site/BookingChallenge", () => ({
  BookingChallenge: ({ onToken }: { onToken: (token: string) => void }) => (
    <button type="button" onClick={() => onToken("valid-token")}>
      Potwierdź weryfikację
    </button>
  ),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: string }) => (
    <a href="/polityka-prywatnosci">{children}</a>
  ),
}));
vi.mock("@/components/site/primitives", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Section: ({ children }: { children: React.ReactNode }) => (
    <section>{children}</section>
  ),
  SectionHeading: ({ title }: { title: string }) => <h2>{title}</h2>,
}));

it("shows a retry on failure and shows no availability only after a successful empty response", async () => {
  fetchSlots.mockRejectedValueOnce(new Error("Offline"));
  fetchSlots.mockResolvedValueOnce([]);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <Booking />
    </QueryClientProvider>,
  );

  try {
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nie udało się wczytać terminów.",
    );
    expect(
      screen.queryByText(/Aktualnie brak wolnych terminów/),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(
      await screen.findByText(/Aktualnie brak wolnych terminów/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Zapytaj e-mailem o kolejny termin" }),
    ).toHaveAttribute(
      "href",
      "mailto:mstanczak06@gmail.com?subject=Pytanie%20o%20wolne%20terminy",
    );
    expect(screen.queryByLabelText("E-mail *")).toBeNull();
    expect(fetchSlots).toHaveBeenCalledTimes(2);
  } finally {
    view.unmount();
    client.clear();
  }
});

it("reveals the form after choosing a time and summarizes the submitted request", async () => {
  fetchSlots.mockResolvedValue([
    { id: "slot", starts_at: "2030-12-10T16:00:00Z" },
  ]);
  send.mockResolvedValue({ ok: true });
  const client = new QueryClient();
  const view = render(
    <QueryClientProvider client={client}>
      <Booking />
    </QueryClientProvider>,
  );
  try {
    const time = await screen.findByRole("group", { name: "Godzina" });
    expect(screen.queryByLabelText("E-mail *")).toBeNull();
    fireEvent.click(time.querySelector("button")!);
    fireEvent.change(screen.getByLabelText("E-mail *"), {
      target: { value: "modelka@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Usługa *"), {
      target: { value: "Manicure hybrydowy" },
    });
    const studio = screen.getByRole("radio", { name: /U stylistki/ });
    const mobile = screen.getByRole("radio", { name: /Z dojazdem/ });
    expect(studio).toBeRequired();
    expect(studio).not.toBeChecked();
    fireEvent.click(mobile);
    const region = screen.getByLabelText(/Miasto lub gmina/);
    expect(region).toBeRequired();
    expect(region).toBeInvalid();
    fireEvent.change(region, { target: { value: "Poznań" } });
    expect(screen.queryByLabelText(/Miejscowość/)).toBeNull();
    expect(screen.getByLabelText(/Ulica lub osiedle/)).toBeRequired();
    expect(screen.getByLabelText(/Numer mieszkania/)).not.toBeRequired();
    fireEvent.click(studio);
    expect(screen.queryByLabelText(/Ulica lub osiedle/)).toBeNull();
    expect(screen.queryByLabelText(/Kod pocztowy/)).toBeNull();
    fireEvent.click(mobile);
    const fill = (label: RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fill(/Miasto lub gmina/, "Komorniki");
    fill(/Miejscowość/, "Plewiska");
    fill(/Miasto lub gmina/, "Suchy Las");
    expect(screen.getByLabelText(/Miejscowość/)).toHaveValue("");
    fill(/Miejscowość/, "Złotniki");
    fill(/Ulica lub osiedle/, "Testowa");
    fill(/Numer domu/, "12B");
    fill(/Numer mieszkania/, "5");
    fill(/Kod pocztowy/, "62002");
    const adult = screen.getByRole("checkbox", { name: /18 lat/ });
    const photos = screen.getByRole("checkbox", { name: /wykonanie zdjęć/ });
    expect(adult).toBeRequired();
    expect(photos).not.toBeRequired();
    fireEvent.click(adult);
    const form = screen.getByLabelText("Usługa *").closest("form")!;
    expect(screen.getByRole("button", { name: "Zgłoś udział" })).toBeDisabled();
    fireEvent.submit(form);
    expect(send).not.toHaveBeenCalled();

    fireEvent.click(
      await screen.findByRole("button", { name: "Potwierdź weryfikację" }),
    );
    expect(
      screen.getByRole("button", { name: "Zgłoś udział" }),
    ).not.toBeDisabled();
    fireEvent.submit(form);
    const receipt = await screen.findByRole("status");
    expect(receipt).toHaveFocus();
    expect(receipt).toHaveTextContent("Manicure hybrydowy");
    expect(send).toHaveBeenCalledWith({
      data: expect.objectContaining({
        location: "mobile",
        address: {
          municipality: "Suchy Las",
          city: "Złotniki",
          street: "Testowa",
          house: "12B",
          apartment: "5",
          postalCode: "62-002",
        },
        adult: true,
        consentPhotos: false,
        turnstileToken: "valid-token",
      }),
    });
    expect(receipt).toHaveTextContent("17:00");
    expect(receipt).toHaveTextContent("modelka@example.com");
  } finally {
    view.unmount();
    client.clear();
  }
});
