import test from "node:test";
import assert from "node:assert/strict";
import { signDeliveryWebhook, verifyDeliveryWebhook } from "../lib/delivery-webhook";

const secret = "test-delivery-secret";
const body = '{"eventId":"evt_1","status":"PICKED_UP"}';

test("accepts a valid delivery webhook signature", () => {
  const signature = signDeliveryWebhook(body, secret);
  assert.ok(verifyDeliveryWebhook(body, signature, secret));
});

test("rejects tampered delivery webhook bodies", () => {
  const signature = signDeliveryWebhook(body, secret);
  assert.ok(!verifyDeliveryWebhook(body + " ", signature, secret));
});

test("rejects a wrong secret and malformed signatures", () => {
  const signature = signDeliveryWebhook(body, secret);
  assert.ok(!verifyDeliveryWebhook(body, signature, "wrong-secret"));
  assert.ok(!verifyDeliveryWebhook(body, "bad-signature", secret));
  assert.ok(!verifyDeliveryWebhook(body, signature, ""));
});
