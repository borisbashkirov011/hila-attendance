// Sign-in links from Hila's dashboard. The dashboard signs "<app>.<expiresAtMs>" with
// SSO_SECRET (same value in both projects); /api/sso checks it and sets the login cookie.
const MAX_TTL_MS = 5 * 60_000;

async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isValidSsoToken(token: string | null, app: string): Promise<boolean> {
  const secret = process.env.SSO_SECRET;
  if (!secret || secret.length < 32 || !token) return false;
  const [tokenApp, expires, sig] = token.split(".");
  const exp = Number(expires);
  if (tokenApp !== app || !sig || !Number.isFinite(exp)) return false;
  const now = Date.now();
  if (exp < now || exp > now + MAX_TTL_MS) return false;
  return sameString(sig, await hmacHex(secret, `${tokenApp}.${expires}`));
}

/** Only same-site paths, never "//evil.com" or "/\evil.com". */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}
