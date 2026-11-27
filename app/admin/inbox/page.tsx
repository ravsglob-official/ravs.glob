import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import SharedInboxClient from "@/components/admin/SharedInboxClient";

export const dynamic = "force-dynamic";

export default async function AdminInboxPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <SharedInboxClient executive={executive} />;
}
