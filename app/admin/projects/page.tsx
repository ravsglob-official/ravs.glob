import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import ProjectsAdminClient from "@/components/admin/ProjectsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <ProjectsAdminClient executive={executive} />;
}
