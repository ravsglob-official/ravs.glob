import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import QuotationsClient from "@/components/admin/QuotationsClient";

export const dynamic = "force-dynamic";

export default async function AdminQuotationsPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <QuotationsClient executive={executive} />;
}
