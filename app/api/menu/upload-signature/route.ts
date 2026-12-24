import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";

export const POST = () => handle(async () => {
  const s = await requirePerm("menu:write");
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Image storage is not configured. Add Cloudinary credentials first." }, { status: 503 });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `restaurantos/menu/${s.rid}`;
  // Cloudinary signature: alphabetically sorted upload parameters + API secret.
  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");
  return NextResponse.json({ cloudName, apiKey, timestamp, folder, signature });
});
