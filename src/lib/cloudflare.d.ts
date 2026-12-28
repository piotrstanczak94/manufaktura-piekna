declare module "cloudflare:workers" {
  export const env: {
    DB: import("./d1.server").D1Binding;
    ACCESS_TEAM?: string;
    ACCESS_AUD?: string;
    BOOKING_ADMIN_URL: string;
    BOOKING_MAIL_FROM: string;
    GMAIL_APP_PASSWORD?: string;
    TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
  };
  export function waitUntil(promise: Promise<unknown>): void;
}
