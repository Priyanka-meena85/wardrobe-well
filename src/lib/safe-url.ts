/**
 * SSRF and open-link guard for any URL that comes from a person (campaign buttons, future webhooks,
 * image-by-URL features). The server never fetches user-supplied URLs today; this exists so that if
 * a feature ever needs to, it has one strict gate: https only, no credentials, no internal hosts.
 */
const PRIVATE_V4 =
  /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;

export function isSafePublicUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  if (u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  if (!h.includes(".") && !h.startsWith("[")) return false; // "localhost", "intranet"
  if (h.startsWith("[") || h.includes(":")) return false; // IPv6 literals
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return !PRIVATE_V4.test(h);
  if (/^\d+$/.test(h.replace(/\./g, "")) || /^0x/i.test(h)) return false; // integer / hex IP tricks
  if (/\.(local|internal|localhost|lan|home|corp)$/.test(h)) return false;
  return true;
}
