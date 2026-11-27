import { NextResponse } from "next/server";
import { readDatabase } from "@/lib/database/store";

export async function GET() {
  const db = readDatabase();
  const published = db.services.filter((s) => s.status === "published");
  return NextResponse.json({
    count: published.length,
    services: published,
  });
}
