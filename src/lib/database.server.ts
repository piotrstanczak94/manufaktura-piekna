import { store, type Database } from "./store.server";
import { d1Database } from "./d1.server";

let local: Database | undefined;

export async function connect() {
  if (import.meta.env.DEV) {
    const { localDatabase } = await import("./local.server");
    local ??= localDatabase(".manufaktura.sqlite");
    return { data: store(local), team: undefined, audience: undefined };
  }
  const { env } = await import("cloudflare:workers");
  return {
    data: store(d1Database(env.DB)),
    team: env.ACCESS_TEAM,
    audience: env.ACCESS_AUD,
  };
}
