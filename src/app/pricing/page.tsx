"use client";
import { useState } from "react";

const plans = [
  { tier: "pro", name: "Pro", price: "R499", credits: "500 AI actions a month" },
  { tier: "enterprise", name: "Enterprise", price: "R1 499", credits: "5 000 AI actions a month" },
];

export default function Pricing() {
  const [email, setEmail] = useState("");
  const [niche, setNiche] = useState("");
  const [note, setNote] = useState("");
  async function subscribe(tier: string) {
    setNote("Opening checkout");
    try {
      const r = await fetch(process.env.NEXT_PUBLIC_BILLING_URL!, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", tier, email, niche }) });
      const b = await r.json();
      if (!b.url) throw new Error(b.error);
      location.href = b.url;
    } catch (e) { setNote((e as Error).message || "Checkout could not start. Try again."); }
  }
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Choose your plan</h1>
      <input className="field" type="email" placeholder="Your email (your key goes here)" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="field" placeholder="Your business, e.g. plumbing in Soweto" value={niche} onChange={(e) => setNiche(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        {plans.map((p) => (
          <section key={p.tier} className="panel space-y-2">
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-3xl text-cash">{p.price}<span className="text-sm text-zinc-400"> a month</span></p>
            <p className="text-sm text-zinc-400">{p.credits}</p>
            <button className="go w-full" onClick={() => subscribe(p.tier)}>Subscribe</button>
          </section>
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-due">{note}</p>
    </main>
  );
}
