import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import ContentCmsClient from "@/components/admin/ContentCmsClient";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  return <ContentCmsClient executive={executive} />;
}
