import { redirect } from "next/navigation";
import RoleWorkspace from "@/components/RoleWorkspace";
import { getSession } from "@/lib/session";
export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.sa || !["CHEF", "MANAGER", "OWNER"].includes(session.role)) redirect("/dashboard");
  return <RoleWorkspace role="Kitchen">{children}</RoleWorkspace>;
}
