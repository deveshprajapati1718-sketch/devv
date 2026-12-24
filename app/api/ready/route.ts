import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Readiness probe: checks database reachability and minimum application configuration. */
export async function GET() {
  const configReady = Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32 && process.env.APP_URL);
  if (!configReady) return NextResponse.json({ ready: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ready: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ready: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
