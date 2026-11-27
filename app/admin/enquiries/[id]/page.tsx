import { redirect } from "next/navigation";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import EnquiryDetailClient from "@/components/admin/EnquiryDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const executive = await getAuthenticatedExecutive();
  if (!executive) redirect("/admin/login");
  const { id } = await params;
  return <EnquiryDetailClient executive={executive} enquiryId={id} />;
}
