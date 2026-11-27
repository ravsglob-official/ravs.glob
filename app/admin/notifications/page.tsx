import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import NotificationsClient from "@/components/admin/NotificationsClient";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <NotificationsClient executive={executive} />;
}
