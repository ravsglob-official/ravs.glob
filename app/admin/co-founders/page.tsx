import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/guard";
import CoFoundersManagementClient from "@/components/admin/CoFoundersManagementClient";

export const dynamic = "force-dynamic";

export default async function AdminCoFoundersPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  if (!isSuperAdmin(executive)) redirect("/admin");
  return (
    <CoFoundersManagementClient executive={executive} initialTab="cofounders" />
  );
}
