import { createHmac, timingSafeEqual } from "crypto";

/** Verify x-delivery-signature: sha256=<hex HMAC-SHA256(rawBody)> */
export function verifyDeliveryWebhook(rawBody: string, header: string, secret: string) {
  if (!secret || !header.startsWith("sha256=")) return false;
  const supplied = Buffer.from(header.slice(7), "hex");
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function signDeliveryWebhook(rawBody: string, secret: string) {
  return `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
}
