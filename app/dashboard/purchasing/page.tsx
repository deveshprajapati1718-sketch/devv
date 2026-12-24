"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
type Ing = { id: string; name: string; unit: string };
type POLine = { id: string; qty: number; receivedQty: number; lineTotal: number; ingredient: Ing };
type PO = { id: string; status: string; supplier: { name: string }; lines: POLine[] };
type Invoice = { id: string; invoiceNumber: string; totalPaise: number; status: string; createdAt: string; payments: { id: string; amountPaise: number; method: string; reference: string | null; paidAt: string }[]; supplier: { name: string }; purchaseOrder: { id: string }; lines: { id: string; quantity: number; lineTotalPaise: number; purchaseOrderLine: { id: string; qty: number; lineTotal: number; ingredient: Ing } }[] };
type PriceQuote = { id: string; supplierId: string; ingredientId: string; quantity: number; lineTotalPaise: number; unitCostPaise: number; recordedAt: string; supplier: { name: string }; ingredient: Ing };
export default function Purchasing() {
  const [d, setD] = useState<{ suppliers: { id: string; name: string }[]; orders: PO[]; ingredients: Ing[]; priceQuotes: PriceQuote[]; invoices: Invoice[] }>({ suppliers: [], orders: [], ingredients: [], priceQuotes: [], invoices: [] });
  const [draft, setDraft] = useState<{ ingredientId: string; qty: number; lineTotal: number }[]>([]);
  const [sup, setSup] = useState(""); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await send("/api/purchasing", "GET"); if (r.ok) setD(r.data); else setErr(r.data.error); }, []);
  useEffect(() => { load(); }, [load]);
  async function act(body: object) { const r = await send("/api/purchasing", "POST", body); setErr(r.ok ? "" : r.data.error); await load(); return r.ok; }
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Suppliers & purchasing</h1>{err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <form className="card flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; const v = new FormData(f); if (await act({ kind: "supplier", name: v.get("n"), phone: v.get("p") || undefined, email: v.get("e") || undefined })) f.reset(); }}><input name="n" required placeholder="Supplier name" className={`${input} flex-1`} /><input name="p" type="tel" placeholder="Phone (optional)" className={input} /><input name="e" type="email" placeholder="Email (optional)" className={input} /><button className="btn-primary">Add supplier</button></form>
      <form className="card space-y-3" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setDraft((x) => [...x, { ingredientId: String(f.get("i")), qty: Number(f.get("q")), lineTotal: Math.round(Number(f.get("t")) * 100) }]); e.currentTarget.reset(); }}>
        <b>New purchase order</b><div className="flex flex-wrap gap-2"><select value={sup} onChange={(e) => setSup(e.target.value)} className={input}><option value="">Supplier…</option>{d.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select name="i" required className={input}>{d.ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}</select><input name="q" type="number" min={1} required placeholder="Quantity" className={`${input} w-28`} /><input name="t" type="number" min={0} step="0.01" required placeholder="Line total" className={`${input} w-28`} /><button className="btn-ghost">Add line</button></div>
        {draft.map((l, i) => <p key={i} className="text-sm">{d.ingredients.find((x) => x.id === l.ingredientId)?.name} × {l.qty} · {fmt(l.lineTotal)}</p>)}
        <button type="button" disabled={!sup || !draft.length} className="btn-primary disabled:opacity-50" onClick={async () => { if (await act({ kind: "po", supplierId: sup, lines: draft })) setDraft([]); }}>Place order</button>
      </form>
      <section className="card space-y-3">
        <div><h2 className="font-semibold">Supplier price history</h2><p className="text-xs text-ink-500">Unit prices are recorded when purchase orders are placed. Amounts are shown in INR; this is order/quote history, not supplier invoice reconciliation.</p></div>
        {!d.priceQuotes.length && <p className="text-sm text-ink-500">No price history yet. Place a purchase order to start tracking supplier prices.</p>}
        {d.priceQuotes.length > 0 && (() => {
          const groups = new Map<string, PriceQuote[]>();
          for (const q of d.priceQuotes) { const key = `${q.supplierId}:${q.ingredientId}`; const list = groups.get(key) || []; list.push(q); groups.set(key, list); }
          const rows = [...groups.values()].map((list) => { const latest = list[0]; const previous = list[1]; const change = previous ? ((latest.unitCostPaise - previous.unitCostPaise) / Math.max(previous.unitCostPaise, 1)) * 100 : null; return { latest, previous, change }; });
          return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-cream-200 text-ink-500"><th className="py-2 pr-3">Ingredient</th><th className="py-2 pr-3">Supplier</th><th className="py-2 pr-3">Latest / unit</th><th className="py-2 pr-3">Previous / unit</th><th className="py-2">Change</th></tr></thead><tbody>{rows.map(({ latest, previous, change }) => <tr key={latest.id} className="border-b border-cream-100"><td className="py-2 pr-3">{latest.ingredient.name} ({latest.ingredient.unit})</td><td className="py-2 pr-3">{latest.supplier.name}</td><td className="py-2 pr-3">{fmt(latest.unitCostPaise)}</td><td className="py-2 pr-3">{previous ? fmt(previous.unitCostPaise) : "—"}</td><td className="py-2">{change === null ? "New" : <span className={change > 0 ? "text-terracotta-600" : change < 0 ? "text-mint-700" : "text-ink-500"}>{change > 0 ? "+" : ""}{change.toFixed(1)}%</span>}</td></tr>)}</tbody></table></div>;
        })()}
      </section>
      <section className="card space-y-3">
        <div><h2 className="font-semibold">Supplier invoices</h2><p className="text-xs text-ink-500">Record invoice lines against quantities already received. Duplicate invoice numbers and over-invoicing are blocked.</p></div>
        {!d.invoices.length && <p className="text-sm text-ink-500">No supplier invoices recorded yet.</p>}
        {d.invoices.map((invoice) => { const paid = invoice.payments.reduce((sum, p) => sum + p.amountPaise, 0); const balance = Math.max(0, invoice.totalPaise - paid); return <div key={invoice.id} className="space-y-2 border-t border-cream-200 py-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><div><b>{invoice.supplier.name}</b><span className="ml-2 text-ink-500">Invoice {invoice.invoiceNumber} · PO {invoice.purchaseOrder.id.slice(0, 8)}</span><p className="text-xs text-ink-500">{invoice.lines.length} line(s) · {new Date(invoice.createdAt).toLocaleDateString()} · {(() => { const expected = invoice.lines.reduce((sum, line) => sum + Math.round((line.purchaseOrderLine.lineTotal / line.purchaseOrderLine.qty) * line.quantity), 0); const delta = invoice.totalPaise - expected; return `PO price variance ${delta > 0 ? "+" : ""}${fmt(delta)}`; })()}</p><p className="mt-1 text-xs">Paid: <b>{fmt(paid)}</b> · Due: <b>{fmt(balance)}</b> · <span className="font-semibold">{balance === 0 ? (paid > 0 ? "PAID" : "NO AMOUNT DUE") : paid > 0 ? "PARTIALLY PAID" : "UNPAID"}</span></p></div><b>{fmt(invoice.totalPaise)}</b></div>
          {invoice.payments.length > 0 && <div className="rounded-lg bg-cream-50 p-2 text-xs"><b>Payment history</b>{invoice.payments.map((payment) => <p key={payment.id}>{new Date(payment.paidAt).toLocaleDateString()} · {payment.method.replaceAll("_", " ")} · {fmt(payment.amountPaise)}{payment.reference ? ` · Ref ${payment.reference}` : ""}</p>)}</div>}
          {balance > 0 && <form className="flex flex-wrap items-end gap-2 rounded-lg bg-cream-50 p-3" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const amountPaise = Math.round(Number(f.get("amount")) * 100); if (amountPaise <= 0 || amountPaise > balance) { setErr("Enter a payment amount within the outstanding balance."); return; } if (await act({ kind: "payment", invoiceId: invoice.id, amountPaise, method: String(f.get("method")), reference: String(f.get("reference") || "").trim() || undefined, note: String(f.get("note") || "").trim() || undefined })) form.reset(); }}><label className="text-xs">Payment (₹)<input name="amount" type="number" min="0.01" max={(balance / 100).toFixed(2)} step="0.01" required className={`${input} mt-1 block w-32`} /></label><label className="text-xs">Method<select name="method" className={`${input} mt-1 block`}><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="CHEQUE">Cheque</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></label><label className="text-xs">Reference<input name="reference" maxLength={100} placeholder="UTR / cheque no. (optional)" className={`${input} mt-1 block`} /></label><label className="text-xs">Note<input name="note" maxLength={500} placeholder="Optional note" className={`${input} mt-1 block`} /></label><button className="btn-primary">Record payment</button></form>}</div>; })}
      </section>
      <section className="card"><h2 className="mb-2 font-semibold">Purchase orders</h2>{!d.orders.length && <p className="text-sm text-ink-500">None yet.</p>}
        {d.orders.map((o) => {
          const openLines = o.lines.filter((line) => line.receivedQty < line.qty);
          return <div key={o.id} className="border-t border-cream-200 py-3 text-sm">
            <div className="flex items-center justify-between"><b>{o.supplier.name}</b><span className={`badge ${o.status === "RECEIVED" ? "bg-mint-100 text-mint-600" : o.status === "PARTIALLY_RECEIVED" ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-600"}`}>{o.status.toLowerCase().replaceAll("_", " ")}</span></div>
            {o.lines.map((l) => <div key={l.id} className="flex flex-wrap justify-between gap-2 py-1 text-ink-500"><span>{l.ingredient.name} · ordered {l.qty} {l.ingredient.unit}</span><span>received {l.receivedQty} / {l.qty} · remaining {Math.max(0, l.qty - l.receivedQty)}</span></div>)}
            {openLines.length > 0 && o.status !== "CANCELLED" && o.status !== "RECEIVED" && <form className="mt-3 space-y-3 border-t border-cream-200 pt-3" onSubmit={async (e) => {
              e.preventDefault(); const f = new FormData(e.currentTarget);
              const lines = openLines.map((line) => {
                const quantity = Number(f.get(`qty-${line.id}`) || 0);
                const expiry = String(f.get(`expiry-${line.id}`) || "");
                const batchReference = String(f.get(`ref-${line.id}`) || "").trim();
                return { lineId: line.id, quantity, ...(expiry ? { expiresAt: new Date(`${expiry}T00:00:00.000Z`).toISOString() } : {}), ...(batchReference ? { batchReference } : {}) };
              }).filter((line) => line.quantity > 0);
              if (!lines.length) { setErr("Enter a received quantity for at least one item."); return; }
              await act({ kind: "receive", id: o.id, lines });
            }}>
              <p className="font-medium">Receive stock (partial receipts supported)</p>
              {openLines.map((line) => <div key={line.id} className="grid grid-cols-1 gap-2 rounded-lg bg-cream-50 p-3 md:grid-cols-4">
                <label className="text-xs font-medium">{line.ingredient.name}<span className="block font-normal text-ink-500">Remaining: {line.qty - line.receivedQty} {line.ingredient.unit}</span><input name={`qty-${line.id}`} type="number" min={0} max={line.qty - line.receivedQty} defaultValue={0} className={`${input} mt-1 w-full`} aria-label={`Quantity received for ${line.ingredient.name}`} /></label>
                <label className="text-xs font-medium">Expiry date<input name={`expiry-${line.id}`} type="date" className={`${input} mt-1 w-full`} /></label>
                <label className="text-xs font-medium">Batch / invoice reference<input name={`ref-${line.id}`} maxLength={100} placeholder="Optional" className={`${input} mt-1 w-full`} /></label>
                <div className="flex items-end"><span className="text-xs text-ink-500">Each receipt creates a separate stock batch.</span></div>
              </div>)}
              <button className="btn-ghost !py-1">Record received quantities</button>
            </form>}
            {(() => {
              const invoiced = new Map<string, number>();
              for (const inv of d.invoices.filter((x) => x.purchaseOrder.id === o.id)) for (const line of inv.lines) {
                const lineId = line.purchaseOrderLine.id;
                if (lineId) invoiced.set(lineId, (invoiced.get(lineId) || 0) + line.quantity);
              }
              const invoiceable = o.lines.filter((line) => line.receivedQty - (invoiced.get(line.id) || 0) > 0);
              if (!invoiceable.length) return null;
              return <form className="mt-3 space-y-2 border-t border-cream-200 pt-3" onSubmit={async (e) => {
                e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
                const lines = invoiceable.map((line) => ({ lineId: line.id, quantity: Number(f.get(`invqty-${line.id}`) || 0), lineTotalPaise: Math.round(Number(f.get(`invtotal-${line.id}`) || 0) * 100) })).filter((line) => line.quantity > 0);
                if (!lines.length) { setErr("Enter invoice quantity for at least one received item."); return; }
                const invoiceNumber = String(f.get("invoiceNumber") || "").trim();
                if (!invoiceNumber) { setErr("Enter supplier invoice number."); return; }
                const invoiceDate = String(f.get("invoiceDate") || "");
                if (await act({ kind: "invoice", purchaseOrderId: o.id, invoiceNumber, ...(invoiceDate ? { invoiceDate: new Date(`${invoiceDate}T00:00:00.000Z`).toISOString() } : {}), lines })) form.reset();
              }}>
                <p className="font-medium">Record supplier invoice</p>
                <div className="flex flex-wrap gap-2"><input name="invoiceNumber" required maxLength={80} placeholder="Supplier invoice number" className={input}/><input name="invoiceDate" type="date" className={input} /></div>
                {invoiceable.map((line) => { const available = line.receivedQty - (invoiced.get(line.id) || 0); return <div key={line.id} className="grid grid-cols-1 gap-2 rounded-lg bg-cream-50 p-3 md:grid-cols-3"><label className="text-xs font-medium">{line.ingredient.name}<span className="block font-normal text-ink-500">Received, not yet invoiced: {available} {line.ingredient.unit}</span><input name={`invqty-${line.id}`} type="number" min={0} max={available} defaultValue={0} className={`${input} mt-1 w-full`}/></label><label className="text-xs font-medium">Invoice line total (₹)<input name={`invtotal-${line.id}`} type="number" min={0} step="0.01" defaultValue="0" className={`${input} mt-1 w-full`}/></label><p className="self-end text-xs text-ink-500">Enter the amount shown on the supplier invoice for this line.</p></div> })}
                <button className="btn-ghost !py-1">Save supplier invoice</button>
              </form>;
            })()}
            {o.status === "RECEIVED" && <p className="mt-2 text-xs text-mint-700">Fully received · all order quantities accounted for</p>}
          </div>;
        })}</section>
    </main>);
}
