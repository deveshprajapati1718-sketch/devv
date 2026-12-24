import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Logo from "@/components/Logo";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession(); if (!s?.sa) redirect("/login");
  return (<div className="min-h-screen"><header className="flex items-center justify-between border-b border-cream-200 bg-white px-6 py-3"><span className="flex items-center gap-3"><Logo /><span className="badge bg-violet-100 text-violet-600">Super Admin</span></span>
    <form action="/api/auth/logout" method="post"><a href="/login" className="btn-ghost" onClick={undefined}>Switch account</a></form></header>{children}</div>);
}
