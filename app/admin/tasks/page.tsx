import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import TasksBoardClient from "@/components/admin/TasksBoardClient";

export const dynamic = "force-dynamic";

export default async function AdminTasksPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <TasksBoardClient executive={executive} />;
}
