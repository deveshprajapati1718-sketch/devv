import Link from "next/link";
import { Receipt, ChefHat, QrCode, Boxes, Truck, Users, BarChart3, ShieldCheck, ArrowRight, Check, Phone, MessageCircle, Store, CreditCard } from "lucide-react";
import Logo from "@/components/Logo";
import ContactForm from "@/components/ContactForm";

const features = [
  { icon: Receipt, title: "POS & Billing", desc: "Handle dine-in, takeaway and delivery orders, payments, discounts and receipts." },
  { icon: ChefHat, title: "Kitchen Display", desc: "Give kitchen teams a focused screen for new, preparing and ready orders." },
  { icon: Truck, title: "Driver Workspace", desc: "Assign deliveries and let drivers see only their own assigned orders." },
  { icon: QrCode, title: "Online & QR Ordering", desc: "Let guests browse a restaurant menu and place orders from a browser." },
  { icon: Boxes, title: "Inventory & Purchasing", desc: "Track ingredients, recipes, suppliers, purchase receipts and wastage." },
  { icon: Users, title: "Staff & Roles", desc: "Give owners, managers, cashiers, chefs and drivers the right access." },
  { icon: BarChart3, title: "Reports & Insights", desc: "Review sales, order activity, stock and branch performance." },
  { icon: Store, title: "Multi-Branch", desc: "Manage multiple branches under one restaurant account." },
  { icon: ShieldCheck, title: "Restaurant Separation", desc: "Keep each restaurant's workspace and business data tenant-scoped." },
];
const steps = [
  ["01", "Create your account", "Register your restaurant and start the trial workspace."],
  ["02", "Set up your restaurant", "Add branches, menu items, team members, tables and delivery zones."],
  ["03", "Run daily operations", "Take orders, send tickets to the kitchen, manage delivery and track sales."],
  ["04", "Choose a subscription", "Choose yearly or lifetime access and submit your payment reference for manual verification."],
];
const faqs = [
  ["Can I try RestaurantOS before buying?", "Create a restaurant account to access the trial workspace. Use your own restaurant setup and test the workflows before choosing a paid plan."],
  ["Can kitchen staff and delivery drivers have separate dashboards?", "Yes. Chef accounts open the Kitchen workspace and delivery accounts open their own Driver workspace after login."],
  ["Can multiple restaurants use the platform?", "RestaurantOS is designed as a multi-tenant platform. Each restaurant has its own account and tenant-scoped records. Production isolation must be verified against your deployed database before launch."],
  ["How do I buy a subscription?", "Create an account, open Billing & Support, choose yearly or lifetime access, pay using the current instructions and submit your UTR. Access starts after the team verifies payment."],
  ["How do I contact the founder?", "Call or WhatsApp Devesh Prajapati at +91 63673 29609, or submit the enquiry form below."],
];

const phone = "+916367329609";
const wa = "https://wa.me/916367329609?text=Hello%20Devesh%2C%20I%20want%20to%20know%20about%20RestaurantOS.";

export default function Home() {
  return (
    <main className="overflow-hidden">
      <header className="sticky top-0 z-30 border-b border-cream-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-ink-700 lg:flex">
            <a href="#features" className="hover:text-terracotta-600">Features</a>
            <a href="#how-it-works" className="hover:text-terracotta-600">How it works</a>
            <Link href="/plans" className="hover:text-terracotta-600">Plans</Link>
            <a href="#about" className="hover:text-terracotta-600">About</a>
            <a href="#contact" className="hover:text-terracotta-600">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">Log in</Link>
            <Link href="/register" className="btn-primary">Try the demo workspace <ArrowRight size={16}/></Link>
          </div>
        </div>
      </header>

      <section className="relative isolate bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
        <div className="absolute -left-24 top-12 -z-10 h-80 w-80 rounded-full bg-terracotta-500/20 blur-3xl"/>
        <div className="absolute -right-24 bottom-0 -z-10 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"/>
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.1fr_.9fr] md:py-28">
          <div>
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-orange-200">RESTAURANT OPERATIONS · ONE PLATFORM</span>
            <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-tight tracking-tight md:text-6xl">Run your restaurant with <span className="text-orange-300">clarity and control.</span></h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">RestaurantOS brings orders, billing, kitchen operations, delivery, inventory, staff and reports into one connected workspace — for restaurants, cafés and cloud kitchens.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary !rounded-xl !px-6 !py-3">Create restaurant account <ArrowRight size={17}/></Link>
              <Link href="/plans" className="inline-flex items-center justify-center rounded-xl border border-white/25 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">Explore plans</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              <span className="flex items-center gap-2"><Check size={16} className="text-emerald-300"/> Separate staff workspaces</span>
              <span className="flex items-center gap-2"><Check size={16} className="text-emerald-300"/> Multi-branch ready</span>
              <span className="flex items-center gap-2"><Check size={16} className="text-emerald-300"/> Browser-based access</span>
            </div>
          </div>
          <div className="rounded-3xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur">
            <div className="rounded-2xl bg-white p-5 text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">RestaurantOS preview</p><h2 className="mt-1 text-xl font-bold">Operations overview</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Sample data</span></div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[["Orders today","48"],["In kitchen","06"],["Ready to serve","03"],["Active deliveries","04"]].map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>)}
              </div>
              <div className="mt-4 space-y-3">
                {[["#104 · Table 4","Paneer Tikka × 2","Preparing","bg-amber-100 text-amber-800"],["#105 · Takeaway","Veg Burger × 1","New","bg-violet-100 text-violet-800"],["#106 · Delivery","Masala Dosa × 2","Ready","bg-emerald-100 text-emerald-800"]].map(([id,item,status,style])=><div key={id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold">{id}</p><p className="text-xs text-slate-500">{item}</p></div><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${style}`}>{status}</span></div>)}
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-400">Illustrative preview — not live restaurant data</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-cream-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-8 sm:grid-cols-3">
          {[["One connected system","POS, kitchen, inventory and delivery"],["Role-based workspaces","Owner, manager, chef and driver"],["Built for growth","Restaurant accounts and branches"]].map(([t,d])=><div key={t} className="flex items-start gap-3"><span className="mt-1 rounded-xl bg-orange-50 p-2 text-terracotta-600"><Check size={18}/></span><div><p className="font-semibold">{t}</p><p className="text-sm text-ink-500">{d}</p></div></div>)}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20">
        <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-widest text-terracotta-600">Platform capabilities</p><h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Every team gets the tools it needs.</h2><p className="mt-4 text-ink-600">A connected workflow from the first order to kitchen preparation, delivery and business reporting.</p></div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({icon:Icon,title,desc})=><article key={title} className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className="inline-flex rounded-xl bg-orange-50 p-3 text-terracotta-600"><Icon size={22}/></span><h3 className="mt-4 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-ink-600">{desc}</p></article>)}
        </div>
      </section>

      <section id="how-it-works" className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-5"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-widest text-orange-300">Getting started</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">From sign-up to service, step by step.</h2></div>
          <div className="mt-10 grid gap-4 md:grid-cols-4">{steps.map(([n,t,d])=><div key={n} className="rounded-2xl border border-white/15 bg-white/5 p-5"><p className="text-3xl font-bold text-orange-300">{n}</p><h3 className="mt-5 font-bold">{t}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{d}</p></div>)}</div>
          <div className="mt-8"><Link href="/register" className="btn-primary !rounded-xl">Start setting up your restaurant <ArrowRight size={16}/></Link></div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-5 py-20">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-widest text-terracotta-600">Subscriptions</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">Choose a plan when you're ready.</h2><p className="mt-3 max-w-2xl text-ink-600">Create your account, explore the trial workspace and compare yearly and lifetime access before requesting payment verification.</p></div><Link href="/plans" className="btn-ghost">View plans & pricing <ArrowRight size={16}/></Link></div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[["Starter","For a single restaurant"],["Professional","For growing restaurant teams"],["Enterprise","For multi-branch operations"]].map(([name,desc])=><div key={name} className="rounded-2xl border border-cream-200 bg-white p-6"><CreditCard className="text-terracotta-600"/><h3 className="mt-4 text-xl font-bold">{name}</h3><p className="mt-1 text-sm text-ink-500">{desc}</p><p className="my-5 text-sm text-ink-700">Plan price and branch limits are shown on the live plans page.</p><Link href="/register" className="btn-primary w-full">Get started</Link></div>)}
        </div>
      </section>

      <section id="about" className="bg-cream-100 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 md:grid-cols-[.8fr_1.2fr]">
          <div className="rounded-3xl bg-slate-950 p-8 text-white"><p className="text-xs font-bold uppercase tracking-widest text-orange-300">Leadership</p><div className="mt-6 grid h-20 w-20 place-items-center rounded-2xl bg-white/10 text-2xl font-bold">DP</div><h2 className="mt-5 text-2xl font-bold">Devesh Prajapati</h2><p className="mt-1 text-orange-200">Founder & CEO, RestaurantOS</p><div className="mt-6 space-y-3 text-sm text-slate-300"><a className="flex items-center gap-2 hover:text-white" href={`tel:${phone}`}><Phone size={16}/> +91 63673 29609</a><a className="flex items-center gap-2 hover:text-white" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16}/> WhatsApp the founder</a></div></div>
          <div><p className="text-xs font-bold uppercase tracking-widest text-terracotta-600">About RestaurantOS</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">Built to make restaurant operations simpler.</h2><p className="mt-5 leading-7 text-ink-700">RestaurantOS is a restaurant operations platform designed to connect the owner, front counter, kitchen, inventory team and delivery staff. Our goal is to help restaurant teams manage daily work from one organized system.</p><p className="mt-4 leading-7 text-ink-700">For product enquiries, onboarding discussions or a guided demo, contact the founder directly or send an enquiry using the form.</p></div>
        </div>
      </section>

      <section id="contact" className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2">
        <div><p className="text-xs font-bold uppercase tracking-widest text-terracotta-600">Contact & sales</p><h2 className="mt-3 text-3xl font-bold md:text-4xl">Let's talk about your restaurant.</h2><p className="mt-4 leading-7 text-ink-600">Request a product demo, ask about subscriptions or discuss onboarding. Share your contact details and the enquiry will be saved in the RestaurantOS Super Admin leads panel.</p><div className="mt-7 space-y-4"><a href={`tel:${phone}`} className="flex items-center gap-3 font-semibold text-ink-900"><span className="rounded-xl bg-orange-50 p-3 text-terracotta-600"><Phone size={20}/></span>+91 63673 29609</a><a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 font-semibold text-ink-900"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><MessageCircle size={20}/></span>Chat on WhatsApp</a><p className="text-sm text-ink-500">Founder & CEO: Devesh Prajapati</p></div></div>
        <div><ContactForm /></div>
      </section>

      <section id="faq" className="bg-white py-20"><div className="mx-auto max-w-4xl px-5"><p className="text-xs font-bold uppercase tracking-widest text-terracotta-600">FAQ</p><h2 className="mt-3 text-3xl font-bold">Frequently asked questions</h2><div className="mt-8 space-y-3">{faqs.map(([q,a])=><details key={q} className="rounded-2xl border border-cream-200 bg-white p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-sm leading-6 text-ink-600">{a}</p></details>)}</div></div></section>

      <footer className="bg-slate-950 py-8 text-white"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 md:flex-row md:items-center md:justify-between"><div><Logo/><p className="mt-2 text-xs text-slate-400">Restaurant operations, connected.</p></div><div className="text-sm text-slate-300">© {new Date().getFullYear()} RestaurantOS · Devesh Prajapati, Founder & CEO</div><a href={`tel:${phone}`} className="text-sm font-semibold text-orange-200">+91 63673 29609</a></div></footer>
      <a href={wa} target="_blank" rel="noreferrer" aria-label="Chat with RestaurantOS on WhatsApp" className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-xl hover:bg-emerald-700"><MessageCircle size={18}/> WhatsApp</a>
    </main>
  );
}
