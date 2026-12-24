import { createHmac, timingSafeEqual } from "crypto";
/** Verifies a Stripe-Signature header (t=timestamp,v1=hmac) against the RAW request body, with a 5-minute replay window. */
export function verifyStripeSignature(raw: string, header: string, secret: string, nowMs = Date.now()) {
  const parts = header.split(",").map((x) => x.split("="));
  const t = parts.find((x) => x[0] === "t")?.[1];
  if (!t || Math.abs(nowMs / 1000 - Number(t)) > 300) return false;
  const exp = createHmac("sha256", secret).update(`${t}.${raw}`).digest();
  return parts.filter((x) => x[0] === "v1").some((x) => { const b = Buffer.from(x[1] ?? "", "hex"); return b.length === exp.length && timingSafeEqual(b, exp); });
}
