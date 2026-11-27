import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import CoFounderPortalClient from "@/components/admin/CoFounderPortalClient";

export const dynamic = "force-dynamic";

export default async function CoFounderDashboardPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/co-founder/login");
  return <CoFounderPortalClient executive={executive} />;
}
