import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import EnquiriesCrmClient from "@/components/admin/EnquiriesCrmClient";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <EnquiriesCrmClient executive={executive} />;
}
