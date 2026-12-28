import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BookingChallenge } from "@/components/site/BookingChallenge";

it("renders an asynchronously loaded Turnstile widget through its onload callback", async () => {
  const receiveToken = vi.fn();
  const renderWidget = vi.fn(
    (
      _container: HTMLElement,
      options: { callback: (token: string) => void },
    ) => {
      options.callback("test-token");
      return "test-widget";
    },
  );
  const removeWidget = vi.fn();
  vi.stubGlobal("turnstile", {
    render: renderWidget,
    remove: removeWidget,
    ready: () => {
      throw new Error("ready cannot be used with an async script");
    },
  });

  const view = render(
    <BookingChallenge siteKey="test-sitekey" onToken={receiveToken} />,
  );
  const script = document.querySelector<HTMLScriptElement>(
    'script[src*="turnstile/v0/api.js"]',
  )!;
  const onload = new URL(script.src).searchParams.get("onload")!;
  try {
    expect(script.async).toBe(true);
    expect(renderWidget).not.toHaveBeenCalled();
    await act(async () => {
      const cloudflareCallback = (
        window as unknown as Record<string, () => void>
      )[onload]!;
      cloudflareCallback();
    });
    expect(renderWidget).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: "test-sitekey", action: "booking" }),
    );
    expect(receiveToken).toHaveBeenCalledWith("test-token");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    view.unmount();
    expect(removeWidget).toHaveBeenCalledWith("test-widget");
  } finally {
    view.unmount();
    script.remove();
    vi.unstubAllGlobals();
  }
});
