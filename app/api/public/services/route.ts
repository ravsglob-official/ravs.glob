import { NextResponse } from "next/server";
import { isSupabaseServiceConfigured, readDatabase } from "@/lib/database/store";
import { getServicesFromDb } from "@/lib/database/supabase-repo";

export async function GET() {
  const allServices = isSupabaseServiceConfigured()
    ? await getServicesFromDb()
    : readDatabase().services;
  const published = allServices.filter((s) => s.status === "published");
  return NextResponse.json({
    count: published.length,
    services: published,
  });
}
