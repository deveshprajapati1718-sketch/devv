import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession } from "@/lib/session";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "CHEF") redirect("/kitchen");
  if (session.role === "DELIVERY") redirect("/driver");
  return (<div className="min-h-screen lg:flex"><Sidebar /><div className="min-w-0 flex-1">{children}</div><ThemeToggle /></div>);
}
