import test from "node:test";
import assert from "node:assert/strict";
import { contactSchema } from "../lib/contact";
const ok = { name: "Asha", email: "ASHA@Example.com", phone: "+91 98765 43210", message: "Please show me a demo" };
test("accepts and normalises a valid message", () => { const r = contactSchema.safeParse(ok); assert.ok(r.success); assert.equal(r.data.email, "asha@example.com"); });
test("rejects bad email, short message and short name", () => { for (const bad of [{ ...ok, email: "nope" }, { ...ok, message: "hi" }, { ...ok, name: "A" }]) assert.ok(!contactSchema.safeParse(bad).success); });
test("rejects invalid phone numbers", () => { for (const phone of ["123", "letters12345"]) assert.ok(!contactSchema.safeParse({ ...ok, phone }).success); });
test("honeypot: a filled hidden field is flagged", () => { const r = contactSchema.safeParse({ ...ok, website: "http://spam" }); assert.ok(!r.success); });
