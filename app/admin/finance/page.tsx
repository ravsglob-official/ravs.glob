import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import FinanceClient from "@/components/admin/FinanceClient";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <FinanceClient executive={executive} />;
}
