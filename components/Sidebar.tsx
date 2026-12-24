"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Receipt, BookOpen, ChefHat, Armchair, Boxes, Truck, Bike, Store, UserCog, CreditCard, Users, Wallet, Sparkles, LogOut, Settings, Landmark, Menu, X, FileBarChart, History, Activity, Layers3 } from "lucide-react";
import Logo from "./Logo";
const nav = [[LayoutDashboard, "Command Center", "/dashboard"], [Receipt, "POS & Billing", "/dashboard/pos"], [BookOpen, "Menu", "/dashboard/menu"], [ChefHat, "Kitchen", "/dashboard/kitchen"],
  [Armchair, "Tables", "/dashboard/tables"], [Boxes, "Inventory", "/dashboard/inventory"], [Landmark, "Cash register", "/dashboard/register"], [Bike, "Delivery", "/dashboard/delivery"], [Store, "Branches", "/dashboard/branches"], [Truck, "Purchasing", "/dashboard/purchasing"], [Users, "Customers", "/dashboard/customers"], [UserCog, "Staff", "/dashboard/staff"], [Wallet, "Finance", "/dashboard/finance"], [Settings, "Settings", "/dashboard/settings"], [CreditCard, "Billing & support", "/dashboard/billing"], [Sparkles, "Insights", "/dashboard/insights"], [FileBarChart, "Reports", "/dashboard/reports"], [History, "Audit history", "/dashboard/audit"], [Activity, "Operations readiness", "/dashboard/operations"], [Layers3, "Advanced workflows", "/dashboard/advanced"]] as readonly (readonly [typeof Users, string, string])[];
const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/login"; };
export default function Sidebar() {
  const path = usePathname(); const [open, setOpen] = useState(false);
  const links = nav.map(([I, t, href]) => href ? (
    <Link key={t} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${path === href ? "bg-terracotta-400/15 font-semibold text-terracotta-600" : "text-ink-700 hover:bg-cream-100"}`}><I size={18} />{t}</Link>
  ) : (<span key={t} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-500/60"><I size={18} />{t}<span className="badge ml-auto bg-cream-200 text-ink-500">Soon</span></span>));
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cream-200 bg-white px-4 py-3 lg:hidden">
        <Link href="/dashboard"><Logo /></Link>
        <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="btn-ghost !p-2">{open ? <X size={20} /> : <Menu size={20} />}</button>
      </header>
      {open && (<div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={() => setOpen(false)}>
        <nav className="absolute right-0 top-0 flex h-full w-72 flex-col overflow-y-auto bg-white p-4 pt-20" onClick={(e) => e.stopPropagation()}>
          <div className="flex-1 space-y-1">{links}</div><button className="btn-ghost mt-3" onClick={logout}><LogOut size={16} />Log out</button></nav></div>)}
      <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-cream-200 bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/dashboard"><Logo /></Link>
        <nav className="mt-6 flex-1 space-y-1">{links}</nav>
        <button className="btn-ghost mt-3" onClick={logout}><LogOut size={16} />Log out</button>
      </aside>
    </>
  );
}
