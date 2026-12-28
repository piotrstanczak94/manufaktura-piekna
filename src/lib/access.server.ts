import { createRemoteJWKSet, jwtVerify } from "jose";

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;
let issuer: string | undefined;

export async function allowed(
  token: string | undefined,
  team: string | undefined,
  audience: string | undefined,
  isAdmin: (email: string) => Promise<boolean>,
) {
  if (!token || !team || !audience || !/^[a-z0-9-]+$/.test(team)) return false;
  const url = `https://${team}.cloudflareaccess.com`;
  if (!jwks || issuer !== url) {
    jwks = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", url));
    issuer = url;
  }
  const verified = await jwtVerify(token, jwks, {
    algorithms: ["RS256"],
    issuer: url,
    audience,
    requiredClaims: ["exp", "sub", "email"],
  }).catch(() => null);
  const email = verified?.payload["email"];
  return (
    typeof email === "string" && email.length > 0 && (await isAdmin(email))
  );
}
