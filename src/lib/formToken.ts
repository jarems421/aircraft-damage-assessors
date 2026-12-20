import { createHmac, timingSafeEqual } from "node:crypto";
import { mailSecret } from "@/lib/mail";

/**
 * A signed record of when the contact page was served, placed in the form as a hidden field. Spam
 * bots post straight to the API, or submit within a second of loading the page; people take longer
 * than a few seconds to fill in a name, email and description. The signature means the time cannot be
 * forged, and it works without JavaScript because the page is rendered per request.
 */
const MIN_AGE_MS = 3_000;

function signature(issued: string) {
  return createHmac("sha256", `form-token:${mailSecret() ?? ""}`).update(issued).digest("base64url");
}
export function issueFormToken() {
  const issued = String(Date.now());
  return `${issued}.${signature(issued)}`;
}
/** True when the token was issued by this site at least a few seconds ago. */
export function isFormTokenValid(token: string) {
  const [issued = "", given = ""] = token.split(".");
  const expected = Buffer.from(signature(issued)), actual = Buffer.from(given);
  if (!/^\d+$/.test(issued) || expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
  return Date.now() - Number(issued) >= MIN_AGE_MS;
}
