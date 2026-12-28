import {
  getCookie,
  getRequestHeader,
  setResponseHeader,
} from "@tanstack/react-start/server";
import { allowed } from "./access.server";
import { connect } from "./database.server";

export async function adminStore() {
  setResponseHeader("Cache-Control", "private, no-store");
  const { data, team, audience } = await connect();
  // RPC requests can land outside /admin. Verify the signed token on every call.
  const token =
    getRequestHeader("cf-access-jwt-assertion") ||
    getCookie("CF_Authorization");
  return (await allowed(token, team, audience, data.isAdmin)) ? data : null;
}
