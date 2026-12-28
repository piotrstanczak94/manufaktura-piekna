import { useEffect, useRef, useState } from "react";
import { bookingFeedback } from "@/content/siteContent";
import { bookingTurnstileAction } from "@/lib/turnstile";
import { Button } from "@/components/ui/button";

type Turnstile = {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      appearance: "interaction-only";
      size: "compact";
      language: "pl";
      retry: "never";
      "response-field": false;
      "expired-callback": () => void;
      "error-callback": () => void;
      callback: (token: string) => void;
    },
  ): string;
  remove(widgetId: string): void;
};

let turnstileScript: Promise<Turnstile> | undefined;

function loadTurnstile() {
  turnstileScript ??= new Promise<Turnstile>((resolve, reject) => {
    const browser = window as Window & {
      turnstile?: Turnstile;
      onBookingTurnstileLoad?: () => void;
    };
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onBookingTurnstileLoad";
    script.async = true;

    const timeout = window.setTimeout(fail, 15_000);
    function done() {
      window.clearTimeout(timeout);
      delete browser.onBookingTurnstileLoad;
    }

    function fail() {
      done();
      script.remove();
      reject(new Error("Turnstile script did not load"));
    }

    browser.onBookingTurnstileLoad = () => {
      const api = browser.turnstile;
      if (!api) return fail();
      done();
      resolve(api);
    };
    script.addEventListener("error", fail, { once: true });
    document.head.append(script);
  }).catch((error: unknown) => {
    turnstileScript = undefined;
    throw error;
  });
  return turnstileScript;
}

export function BookingChallenge({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"pending" | "verified" | "failed">(
    "pending",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let widget: { api: Turnstile; id: string } | undefined;

    function fail() {
      if (!active) return;
      onToken(null);
      setStatus("failed");
    }

    void loadTurnstile()
      .then((api) => {
        if (!active || !containerRef.current) return;
        const id = api.render(containerRef.current, {
          sitekey: siteKey,
          action: bookingTurnstileAction,
          appearance: "interaction-only",
          size: "compact",
          language: "pl",
          retry: "never",
          "response-field": false,
          "error-callback": fail,
          "expired-callback": () => {
            if (!active) return;
            onToken(null);
            setStatus("pending");
          },
          callback: (token) => {
            if (!active) return;
            onToken(token);
            setStatus("verified");
          },
        });
        widget = { api, id };
      })
      .catch(fail);

    return () => {
      active = false;
      if (widget) widget.api.remove(widget.id);
    };
  }, [siteKey, onToken, attempt]);

  return (
    <div>
      <div ref={containerRef} />
      {status === "pending" && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {bookingFeedback.verificationLoading}
        </p>
      )}
      {status === "failed" && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {bookingFeedback.verificationWidgetFailed}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStatus("pending");
              setAttempt((value) => value + 1);
            }}
          >
            {bookingFeedback.retryVerification}
          </Button>
        </div>
      )}
    </div>
  );
}
