import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Route } from "@/routes/admin";

const { readRole, getSession, from } = vi.hoisted(() => ({
  readRole: vi.fn(),
  getSession: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-router")>(),
  Link: ({ children }: { children: string }) => <a href="/">{children}</a>,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from,
  },
}));

it.each([null, { role: "admin" }])("requires an assigned admin role (%j)", async (role) => {
  getSession.mockResolvedValue({ data: { session: { user: { id: "owner-id" } } } });
  readRole.mockResolvedValue({ data: role, error: null });
  from.mockReset().mockImplementation((table: string) => ({
    select: () => table === "user_roles"
      ? { eq: () => ({ eq: () => ({ maybeSingle: readRole }) }) }
      : { eq: () => ({ order: async () => ({ data: [] }) }), gte: () => ({ order: async () => ({ data: [] }) }), order: async () => ({ data: [] }) },
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Admin = Route.options.component!;
  const view = render(<QueryClientProvider client={client}><Admin /></QueryClientProvider>);
  try {
    if (role) {
      expect(await screen.findByRole("tab", { name: /Zgłoszenia/ })).toBeInTheDocument();
    } else {
      expect(await screen.findByText("To konto nie ma dostępu do panelu.")).toBeInTheDocument();
      expect(from.mock.calls).toEqual([["user_roles"]]);
    }
  } finally {
    view.unmount();
    client.clear();
  }
});
