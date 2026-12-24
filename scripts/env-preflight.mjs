import fs from "node:fs";

// Load local env files for this standalone Node script; real process env wins.
for (const file of [".env", ".env.local"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || Object.hasOwn(process.env, match[1])) continue;
    let raw = match[2].trim();
    if ((raw.startsWith("\"") && raw.endsWith("\"")) || (raw.startsWith("'") && raw.endsWith("'"))) raw = raw.slice(1, -1);
    else raw = raw.replace(/\s+#.*$/, "");
    process.env[match[1]] = raw;
  }
}
const production = process.env.NODE_ENV === "production";
const errors = [];
const warnings = [];
const value = (key) => (process.env[key] || "").trim();
const required = ["DATABASE_URL", "DIRECT_URL", "AUTH_SECRET", "APP_URL"];
for (const key of required) if (!value(key)) errors.push(`${key} is required`);
if (value("AUTH_SECRET") && value("AUTH_SECRET").length < 32) errors.push("AUTH_SECRET must contain at least 32 characters");
if (production && value("APP_URL") && !value("APP_URL").startsWith("https://")) errors.push("APP_URL must use https:// in production");
if (production && value("SEED_DEMO").toLowerCase() === "true") errors.push("SEED_DEMO must not be true in production");
const stripe = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"].map(value);
if (stripe.some(Boolean) && !stripe.every(Boolean)) errors.push("Configure both STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET, or leave both empty");
const cloudinary = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].map(value);
if (cloudinary.some(Boolean) && !cloudinary.every(Boolean)) errors.push("Configure all three Cloudinary variables, or leave all three empty");
if (value("DELIVERY_WEBHOOK_SECRET") && value("DELIVERY_WEBHOOK_SECRET").length < 32) errors.push("DELIVERY_WEBHOOK_SECRET must contain at least 32 characters when configured");
if (!production && value("SEED_DEMO").toLowerCase() === "true") warnings.push("Demo seeding is enabled; disable it before production deployment.");
if (!value("STRIPE_SECRET_KEY")) warnings.push("Stripe is not configured; online payments remain disabled.");
if (!value("CLOUDINARY_API_SECRET")) warnings.push("Cloudinary is not configured; remote menu image upload remains disabled.");
for (const warning of warnings) console.warn(`WARNING: ${warning}`);
for (const error of errors) console.error(`ERROR: ${error}`);
if (errors.length) process.exit(1);
console.log(`Environment preflight passed (${production ? "production" : "non-production"} mode). This checks configuration presence/shape only; it does not test database or provider connectivity.`);
