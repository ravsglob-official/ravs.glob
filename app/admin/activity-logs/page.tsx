import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/guard";
import ActivityLogsClient from "@/components/admin/ActivityLogsClient";

export const dynamic = "force-dynamic";

export default async function AdminActivityLogsPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  if (!isSuperAdmin(executive)) redirect("/admin");
  return <ActivityLogsClient executive={executive} />;
}
