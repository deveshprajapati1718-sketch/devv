"use client";
import { LogOut } from "lucide-react";
import Logo from "@/components/Logo";

export default function RoleWorkspace({ role, children }: { role: "Kitchen" | "Driver"; children: React.ReactNode }) {
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <div className="min-h-screen bg-cream-50">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-cream-200 bg-white px-5 py-3">
        <div className="flex items-center gap-4"><Logo /><span className="hidden rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-ink-600 sm:inline">{role} Workspace</span></div>
        <button onClick={logout} className="btn-ghost !py-2"><LogOut size={16}/> Log out</button>
      </header>
      {children}
    </div>
  );
}
