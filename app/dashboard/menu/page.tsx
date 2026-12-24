"use client";
import { useCallback, useEffect, useState } from "react";
import { fmt } from "@/lib/api";
type Cat = { id: string; name: string; items: { id: string; name: string; price: number; isVeg: boolean; available: boolean; imageUrl?: string | null; allergens?: string[]; spiceLevel?: string | null }[] };
const post = (b: object) => fetch("/api/menu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
export default function MenuPage() {
  const [cats, setCats] = useState<Cat[]>([]); const [err, setErr] = useState("");
  const load = useCallback(() => fetch("/api/menu").then((r) => r.json()).then((d) => setCats(d.categories ?? [])), []);
  useEffect(() => { load(); }, [load]);
  const f = "rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm";
  async function addCat(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const fd = new FormData(e.currentTarget); const r = await post({ kind: "category", name: fd.get("name") }); e.currentTarget.reset(); setErr(r.ok ? "" : "Not allowed"); load(); }
  async function uploadMenuImage(file: File): Promise<string> {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG or WebP image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Image must be 5 MB or smaller.");
    const signed = await fetch("/api/menu/upload-signature", { method: "POST" });
    const config = await signed.json();
    if (!signed.ok) throw new Error(config.error ?? "Could not prepare secure image upload.");
    const body = new FormData();
    body.set("file", file); body.set("api_key", config.apiKey); body.set("timestamp", String(config.timestamp));
    body.set("folder", config.folder); body.set("signature", config.signature);
    const uploaded = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, { method: "POST", body });
    const result = await uploaded.json();
    if (!uploaded.ok || !result.secure_url) throw new Error(result.error?.message ?? "Image upload failed.");
    return result.secure_url as string;
  }
  async function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form);
    try {
      const file = fd.get("imageFile");
      const imageUrl = file instanceof File && file.size ? await uploadMenuImage(file) : String(fd.get("imageUrl") || "");
      const r = await post({ kind: "item", categoryId: fd.get("categoryId"), name: fd.get("name"), price: Math.round(Number(fd.get("price")) * 100), isVeg: fd.get("isVeg") === "on", imageUrl: imageUrl || undefined, allergens: String(fd.get("allergens") || "").split(",").map((x) => x.trim()).filter(Boolean), spiceLevel: fd.get("spiceLevel") || undefined });
      setErr(r.ok ? "" : "Could not save item"); if (r.ok) form.reset(); load();
    } catch (error) { setErr(error instanceof Error ? error.message : "Image upload failed."); }
  }
  async function replaceImage(id: string, file?: File) {
    if (!file) return;
    try {
      const imageUrl = await uploadMenuImage(file);
      const r = await fetch(`/api/menu/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageUrl }) });
      if (!r.ok) throw new Error("Image uploaded but could not be attached to the menu item.");
      setErr(""); load();
    } catch (error) { setErr(error instanceof Error ? error.message : "Image update failed."); }
  }
  async function toggle(id: string, available: boolean) { await fetch(`/api/menu/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ available }) }); load(); }
  return (
    <main className="space-y-6 p-5 md:p-8">
      <h1 className="font-display text-3xl font-bold">Menu</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={addCat} className="card flex gap-2"><input name="name" required placeholder="New category" className={`${f} flex-1`} /><button className="btn-primary">Add</button></form>
        <form onSubmit={addItem} className="card flex flex-wrap gap-2">
          <select name="categoryId" required className={f}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input name="name" required placeholder="Dish name" className={`${f} flex-1`} /><input name="price" type="number" step="0.01" min="0" required placeholder="Price" className={`${f} w-24`} />
          <input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload food photo (max 5 MB)" className={`${f} min-w-48 flex-1`} /><input name="imageUrl" type="url" placeholder="Or paste HTTPS image URL" className={`${f} min-w-48 flex-1`} /><input name="allergens" placeholder="Allergens (comma separated)" className={`${f} min-w-40`} /><select name="spiceLevel" className={f}><option value="">No spice label</option><option value="MILD">Mild</option><option value="MEDIUM">Medium</option><option value="HOT">Hot</option></select><label className="flex items-center gap-1 text-sm"><input type="checkbox" name="isVeg" defaultChecked />Veg</label><button className="btn-primary">Add dish</button></form>
      </div>
      <div className="card flex flex-wrap items-center gap-3 text-sm"><b>CSV</b><a className="btn-ghost !py-1.5" href="/api/menu/export">Export menu</a>
        <label className="btn-ghost cursor-pointer !py-1.5">Import CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const r = await fetch("/api/menu/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csv: await f.text() }) }); const j = await r.json(); setErr(r.ok ? `Imported: ${j.created} new, ${j.updated} updated` : (j.errors ? j.errors.slice(0, 5).map((x: { line: number; error: string }) => `line ${x.line}: ${x.error}`).join("; ") : j.error)); load(); }} /></label>
        <span className="text-ink-500">Columns: category, name, price, veg (yes/no), description, available (yes/no). Nothing is imported if any row is invalid.</span></div>
      {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      {!cats.length && <div className="card text-sm text-ink-500">No categories yet. Create your first one above.</div>}
      {cats.map((c) => (<section key={c.id} className="card"><h2 className="mb-3 font-semibold">{c.name}</h2>
        {c.items.map((i) => (<div key={i.id} className="flex items-center justify-between border-t border-cream-200 py-2 text-sm"><span className="flex items-center gap-3">{i.imageUrl && <img src={i.imageUrl} alt={i.name} className="h-12 w-12 rounded-lg object-cover" />}<span>{i.name} · {fmt(i.price)}<small className="block text-ink-500">{[i.spiceLevel, ...(i.allergens ?? []).map((a) => `Allergen: ${a}`)].filter(Boolean).join(" · ")}</small></span></span>
          <span className="flex items-center gap-2"><label className="cursor-pointer text-xs underline">Change photo<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void replaceImage(i.id, file); }} /></label><button onClick={() => toggle(i.id, !i.available)} className={`badge ${i.available ? "bg-mint-100 text-mint-600" : "bg-cream-200 text-ink-500"}`}>{i.available ? "Available" : "Hidden"}</button></span></div>))}</section>))}
    </main>
  );
}
