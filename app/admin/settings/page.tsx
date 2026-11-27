import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import SettingsAdminClient from "@/components/admin/SettingsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <SettingsAdminClient executive={executive} />;
}
