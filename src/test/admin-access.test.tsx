import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Route } from "@/routes/admin";

const dashboard = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: string }) => <a href="/">{children}</a>,
}));

vi.mock("@/lib/admin.functions", () => ({ dashboard }));

it.each([null, { slots: [], bookings: [], messages: [] }])(
  "shows the dashboard only when the server authorizes Access and the role (%j)",
  async (data) => {
    dashboard.mockResolvedValue(data);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const Admin = Route.options.component!;
    const view = render(
      <QueryClientProvider client={client}>
        <Admin />
      </QueryClientProvider>,
    );
    try {
      if (data) {
        expect(
          await screen.findByRole("tab", { name: /Zgłoszenia/ }),
        ).toBeInTheDocument();
      } else {
        expect(
          await screen.findByText("To konto nie ma dostępu do panelu."),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole("tab", { name: /Zgłoszenia/ }),
        ).not.toBeInTheDocument();
      }
    } finally {
      view.unmount();
      client.clear();
    }
  },
);
