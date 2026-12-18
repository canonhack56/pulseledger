"use client";
import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Activity, KeyRound, Plug } from "lucide-react";
import { callPro } from "@/lib/pro-client";
import * as demo from "@/lib/demo-data";

type Inv = { number: string; client: string; amount_zar: number; days_overdue: number; score: number; status?: string; email?: string; phone?: string; paid_date?: string; due_date?: string };
type Lead = (typeof demo.leads)[number];
type Draft = { id: string | number; inv: Inv; message: string; phone: string; email: string };
type Res = { result: any; trace?: { tool: string; ok: boolean }[] };
const stage = (d: number) => (d > 30 ? "Final Notice" : d > 14 ? "Firm Reminder" : "Friendly Nudge");
const draftFor = (i: Inv) => `Hi ${i.client}, ${i.number} for ${demo.zar(i.amount_zar)} is ${i.days_overdue} days overdue. Could you let us know the payment date?`;
const chips = ["Run Full Morning Revenue Sweep", "Chase All Overdue Invoices via WhatsApp & Email", "Scan Inbox for New Quote Requests & Book Slots", "Audit Local Competitors & Suggest Price Adjustments"];
const demoOnly = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

const fromRow = (r: any): Draft => ({ id: r.id, inv: r.invoice, message: r.message, phone: r.phone, email: r.email });

export default function Page() {
  const [live, setLive] = useState(!demoOnly);
  const [auto, setAuto] = useState(false);
  const [tab, setTab] = useState(0);
  const [modal, setModal] = useState<"" | "key" | "apps">("");
  const [edit, setEdit] = useState<Inv | null>(null);
  const [msg, setMsg] = useState("");
  const [to, setTo] = useState({ phone: "", email: "" });
  const [cfg, setCfg] = useState({ phone_number_id: "", sheet_id: "", price_list: "" });
  const [owner, setOwner] = useState({ phone: "", on: false });
  const [key, setKey] = useState("");
  const [status, setStatus] = useState("");
  const [cmd, setCmd] = useState("");
  const [busy, setBusy] = useState(false);
  const [queue, setQueue] = useState<Draft[]>([]);
  const [flash, setFlash] = useState(false);
  const [real, setReal] = useState<Inv[] | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [found, setFound] = useState<Lead[]>([]);
  const [market, setMarket] = useState<any>(null);
  const add = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString("en-ZA")} ${s}`, ...l].slice(0, 60));

  useEffect(() => {
    setKey(localStorage.getItem("pl_license") ?? "");
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); document.getElementById("cmd")?.focus(); }
      if (e.key === "Escape") { setModal(""); setEdit(null); }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  useEffect(() => {
    if (!live) return;
    callPro<{ drafts: any[] }>("drafts_list").then((r) => setQueue(r.drafts.map(fromRow))).catch((e) => add(`Error: ${(e as Error).message}`));
  }, [live]);
  useEffect(() => {
    if (live) return;
    let i = 0;
    const t = setInterval(() => { add("(sample) " + demo.traces[i++ % demo.traces.length]); }, 3500);
    return () => clearInterval(t);
  }, [live]);

  async function pro(action: Parameters<typeof callPro>[0], payload: Record<string, unknown>) {
    setBusy(true); add(`[AI] Running ${action}`);
    try {
      const r = await callPro<Res>(action, payload);
      r.trace?.forEach((t) => add(`[MCP: ${t.tool}] ${t.ok ? "done" : "failed"}`));
      return r;
    } catch (e) { add(`Error: ${(e as Error).message}`); }
    finally { setBusy(false); }
  }
  async function command(text: string) {
    if (!text.trim()) return;
    if (!live) return add(`(sandbox) Simulated: ${text}. Nothing was sent.`);
    if (auto && !confirm("Autopilot can send messages and create records. Run it?")) return;
    const r = await pro("natural_language_command", { command: text, auto_send: auto });
    if (r) add(r.result.reply);
  }
  async function chase(i: Inv, send: boolean) {
    if (!live) { add(`(sandbox) Simulated ${stage(i.days_overdue)} for ${i.number}`); setEdit(null); return; }
    if (send && !to.phone && !to.email) return add("Error: add a recipient phone or email first");
    const r = await pro("chase_invoice", { invoice: { ...i, ...to }, auto_send: send, message: msg || undefined, ...cfg });
    if (!r) return;
    add(r.result.sent ? `${i.number} sent` : send ? `${i.number} was not sent` : "Draft ready for approval");
    if (!send) setMsg(r.result.message);
  }
  async function enqueue(i: Inv) {
    if (queue.some((d) => d.inv.number === i.number)) return add(`${i.number} is already waiting for approval`);
    const draft = { inv: i, message: draftFor(i), phone: i.phone ?? "", email: i.email ?? "" };
    let id: string | number = Date.now();
    if (live) {
      try {
        const r = await callPro<{ draft: any }>("drafts_save", { draft: { invoice: i, message: draft.message, phone: draft.phone, email: draft.email } });
        id = r.draft.id;
      } catch (e) { return add(`Error: ${(e as Error).message}`); }
    }
    setQueue((q) => [...q, { ...draft, id }]);
    add(`[AI] Drafted ${stage(i.days_overdue)} for ${i.number}, waiting in Approvals`); setFlash(true); setTimeout(() => setFlash(false), 1500);
  }
  function editDraft(d: Draft, patch: Partial<Draft>) {
    const next = { ...d, ...patch };
    setQueue((q) => q.map((x) => (x.id === d.id ? next : x)));
    if (!live) return;
    clearTimeout((editDraft as any).t);
    (editDraft as any).t = setTimeout(() => callPro("drafts_save", { draft: { id: next.id, invoice: next.inv, message: next.message, phone: next.phone, email: next.email } }).catch((e) => add(`Error saving draft: ${(e as Error).message}`)), 700);
  }
  async function discard(d: Draft) {
    if (live) { try { await callPro("drafts_delete", { id: d.id }); } catch (e) { return add(`Error: ${(e as Error).message}`); } }
    setQueue((q) => q.filter((x) => x.id !== d.id));
  }
  async function approve(d: Draft) {
    if (!live) { add(`(sandbox) Simulated send of ${d.inv.number}. Nothing was sent.`); setQueue((q) => q.filter((x) => x.id !== d.id)); return; }
    if (!d.phone && !d.email) return add("Error: add a phone or email before approving");
    if (!confirm(`Send this message about ${d.inv.number}?`)) return;
    const r = await pro("chase_invoice", { invoice: { ...d.inv, phone: d.phone, email: d.email }, auto_send: true, message: d.message, ...cfg });
    if (r?.result.sent) { add(`${d.inv.number} sent`); await discard(d); }
    else add(`${d.inv.number} was not sent. It stays in Approvals.`);
  }
  const open = (i: Inv) => { setEdit(i); setMsg(draftFor(i)); setTo({ phone: "", email: "" }); };
  async function loadInvoices() {
    if (!cfg.sheet_id) return add("Error: add your Google Sheet ID under Integrations first");
    const r = await pro("read_invoices" as any, { sheet_id: cfg.sheet_id });
    if (!r) return;
    const list = (r.result.invoices as Inv[]).map((i) => ({ ...i, score: Math.max(5, Math.round(100 - i.days_overdue * 1.2)) }));
    setReal(list); add(`Loaded ${list.length} invoices from your sheet`);
  }
  async function saveSummary(on: boolean) {
    const r = await pro("summary_settings" as any, { enabled: on, owner_phone: owner.phone, phone_number_id: cfg.phone_number_id, sheet_id: cfg.sheet_id });
    if (r) { setOwner({ ...owner, on }); add(on ? "Weekly summary switched on: Mondays at 08:00" : "Weekly summary switched off"); }
  }
  async function scan() {
    const price_list = cfg.price_list.split("\n").filter(Boolean);
    const r = await pro("extract_and_quote", { price_list, sheet_id: cfg.sheet_id });
    if (r) setFound(r.result.leads ?? []);
  }
  async function connect(toolkit: string) {
    const tabRef = window.open("", "_blank");
    const r = (await pro("get_auth_url", { toolkit })) as unknown as { url?: string } | undefined;
    if (r?.url && tabRef) tabRef.location.href = r.url; else tabRef?.close();
  }
  async function verify() {
    localStorage.setItem("pl_license", key.trim());
    setStatus("Checking");
    try {
      const r = await callPro<{ client: string; tier: string; remaining: number }>("verify_key");
      setStatus(`${r.client}: ${r.tier} plan, ${r.remaining} credits left`); setLive(true); setFound([]);
    } catch (e) { setStatus((e as Error).message); }
  }

  const invs: Inv[] = live && real ? real.filter((i) => i.status !== "paid" && i.days_overdue > 0) : demo.invoices;
  const month = new Date().toISOString().slice(0, 7);
  const collected = (real ?? []).filter((i) => i.status === "paid" && i.paid_date?.startsWith(month)).reduce((n, i) => n + i.amount_zar, 0);
  const overdue = invs.reduce((n, i) => n + i.amount_zar, 0);
  const paidCount = (real ?? []).filter((i) => i.status === "paid").length;
  const rate = real && real.length ? Math.round((paidCount / real.length) * 100) + "%" : "";
  const ringDone = live && real ? (real ?? []).filter((i) => i.status === "paid").reduce((n, i) => n + i.amount_zar, 0) : 186400;
  const ringTotal = live && real ? ringDone + overdue : 186400 + 95550;
  const ringPct = ringTotal ? Math.round((ringDone / ringTotal) * 100) : 0;
  const kpiList = live && real ? [
    { ...demo.kpis[0], value: demo.zar(collected), data: [] as number[] },
    { ...demo.kpis[1], value: demo.zar(overdue), data: [] as number[] },
    { ...demo.kpis[2], value: "Needs inbox scan", data: [] as number[] },
    { ...demo.kpis[3], label: "Invoices paid", value: rate, data: [] as number[] },
    { ...demo.kpis[4], label: "Overdue invoices", value: String(invs.length), data: [] as number[] },
  ] : demo.kpis;
  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto flex items-center gap-2 text-xl font-semibold"><span className="live-dot" aria-hidden />PulseLedger<span className="text-xs font-normal text-zinc-400">{live ? "live" : "sandbox"}</span></h1>
        <button className="btn" aria-pressed={auto} onClick={() => setAuto(!auto)}>{auto ? "Full Autopilot" : "Manual Approval"}</button>
        <button className="btn" onClick={() => setLive(!live)}>{live ? "Live Pro" : "Sandbox"}</button>
        <button className="btn flex items-center gap-1" onClick={() => setModal("apps")}><Plug size={14} />Integrations</button>
        <button className="btn flex items-center gap-1" onClick={() => setModal("key")}><KeyRound size={14} />Pro license</button>
      </header>
      <section className="panel space-y-2">
        <form onSubmit={(e) => { e.preventDefault(); command(cmd); }} className="flex gap-2">
          <input id="cmd" className="field" value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder="Tell the agent what to do (Cmd+K)" />
          <button className="go" disabled={busy}>Run</button>
        </form>
        <div className="flex flex-wrap gap-2">{chips.map((c) => <button key={c} className="btn" disabled={busy} onClick={() => command(c)}>{c}</button>)}</div>
      </section>
      <p className="text-sm text-due">{live ? (real ? "Showing your real invoices from Google Sheets." : "Showing sample data until you load your invoices.") : "Sandbox: sample data only. Nothing is sent."}</p>
      <section className="panel hero flex flex-wrap items-center gap-6">
        <svg width="96" height="96" viewBox="0 0 36 36" role="img" aria-label={`${ringPct}% of billed cash collected`}>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="#22222A" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${ringPct} 100`} pathLength={100} transform="rotate(-90 18 18)" className="ring" />
          <text x="18" y="21" textAnchor="middle" fill="#e4e4e7" fontSize="8" fontWeight="600">{ringPct}%</text>
        </svg>
        <div><p className="text-sm text-zinc-400">Billed cash collected</p><p className="text-3xl font-semibold tabular-nums">{demo.zar(ringDone)} <span className="text-base font-normal text-zinc-400">of {demo.zar(ringTotal)}</span></p>
          <p className="text-sm text-due">{demo.zar(overdue)} still recoverable across {invs.length} invoices</p></div>
      </section>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpiList.map((k) => (
          <div key={k.label} className="panel">
            <p className="text-xs text-zinc-400">{k.label}</p><p className="text-2xl font-semibold tabular-nums">{k.value}</p>
            <div className="h-8"><ResponsiveContainer><LineChart data={k.data.map((v) => ({ v }))}><Line dataKey="v" stroke="#10B981" dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
          </div>
        ))}
      </section>
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-8">
          <nav className="flex flex-wrap gap-2">{["Collections", "Lead to quote", "Market radar", "Approvals"].map((t, i) => <button key={t} className={`btn ${tab === i ? "border-ai text-ai" : ""} ${i === 3 && flash ? "pop" : ""}`} onClick={() => setTab(i)}>{t}{i === 3 && queue.length > 0 && <span className="ml-1.5 rounded-full bg-due px-1.5 text-xs font-semibold text-ink">{queue.length}</span>}</button>)}</nav>
          {tab === 0 && live && <button className="go" disabled={busy} onClick={loadInvoices}>Load my invoices</button>}
          {tab === 0 && [...invs].sort((a, b) => b.amount_zar * b.score - a.amount_zar * a.score).map((i) => (
            <article key={i.number} className="panel flex flex-wrap items-center gap-3">
              <div className="mr-auto"><p className="font-medium">{i.client} <span className="text-cash">{demo.zar(i.amount_zar)}</span></p>
                <p className="text-xs text-zinc-400">{i.number}, {i.days_overdue} days overdue, sample recovery score {i.score}%</p></div>
              <span className="text-xs text-due">{stage(i.days_overdue)}</span>
              <button className="btn" onClick={() => open(i)}>Preview</button>
              <button className="go" disabled={busy} onClick={() => enqueue(i)}>Execute AI Chase</button>
            </article>
          ))}
          {tab === 1 && <>
            {live && <button className="go" disabled={busy} onClick={scan}>Scan inbox</button>}
            {(live ? found : demo.leads).map((l, n) => (
              <article key={n} className="panel space-y-2">
                <p className="font-medium">{l.name} <span className="text-cash">{l.amount_zar ? demo.zar(l.amount_zar) : "Price needed"}</span></p>
                <p className="text-xs text-zinc-400">{l.scope} ({l.contact}). Slot: {l.proposed_slot}</p><p className="text-sm">{l.reply}</p>
                <button className="go" disabled={busy} onClick={() => {
                  if (!live) return add(`(sandbox) Simulated quote and booking for ${l.name}`);
                  if (confirm(`Send to ${l.contact} and book ${l.proposed_slot}?`)) pro("natural_language_command", { auto_send: true, command: `Send this quote and book the calendar slot: ${JSON.stringify(l)}` }).then((r) => r && add(r.result.reply));
                }}>Send Quote & Lock Calendar Slot</button>
              </article>
            ))}
            {live && !found.length && <p className="panel text-sm">No leads yet. Add your prices under Integrations, then scan the inbox.</p>}
          </>}
          {tab === 3 && <>
            {!queue.length && <p className="panel text-sm text-zinc-400">Nothing waiting. Press Execute AI Chase on an invoice and the draft lands here for your approval.</p>}
            {queue.map((d) => (
              <article key={d.id} className="panel space-y-2 border-l-2 border-l-due">
                <p className="font-medium">{d.inv.client} <span className="text-cash">{demo.zar(d.inv.amount_zar)}</span> <span className="text-xs text-due">{stage(d.inv.days_overdue)}</span></p>
                <textarea aria-label={`Message for ${d.inv.number}`} className="field h-24" value={d.message} onChange={(e) => editDraft(d, { message: e.target.value })} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className="field" placeholder="Phone" value={d.phone} onChange={(e) => editDraft(d, { phone: e.target.value })} />
                  <input className="field" placeholder="Email" value={d.email} onChange={(e) => editDraft(d, { email: e.target.value })} />
                </div>
                <div className="flex gap-2"><button className="go" disabled={busy} onClick={() => approve(d)}>Approve and send</button><button className="btn" onClick={() => discard(d)}>Discard</button></div>
              </article>
            ))}
          </>}
          {tab === 2 && <>
            {live && <button className="go" disabled={busy} onClick={async () => { const r = await pro("market_radar", {}); if (r) setMarket(r.result); }}>Run market audit</button>}
            {live ? market && <pre className="panel whitespace-pre-wrap text-sm">{market.grounded ? "Based on web results" : "General hypotheses, no web evidence"}{"\n"}{JSON.stringify({ findings: market.findings, recommendations: market.recommendations }, null, 2)}</pre>
              : demo.radar.map((r) => (
                <article key={r.metric} className="panel space-y-1">
                  <p className="font-medium">{r.metric}: you {r.you}, market {r.market}</p><p className="text-sm text-zinc-400">{r.advice}</p>
                  <button className="btn" onClick={() => add(`(sandbox) Strategy noted for ${r.metric}: ${r.advice}`)}>Apply Dynamic Pricing Strategy</button>
                </article>
              ))}
          </>}
        </section>
        <aside className="panel lg:col-span-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Activity size={14} className={`text-ai ${busy ? "animate-pulse" : ""}`} />Agent Neural Stream</h2>
          <ul aria-live="polite" className="h-96 space-y-2 overflow-y-auto font-mono text-xs">{log.map((l, i) => <li key={log.length - i} className="break-words">{l}</li>)}</ul>
        </aside>
      </div>
      {(modal || edit) && (
        <div className="fixed inset-0 z-10 flex justify-end bg-black/70" onClick={() => { setModal(""); setEdit(null); }}>
          <div role="dialog" aria-modal="true" className="h-full w-full max-w-md space-y-3 overflow-y-auto border-l border-line bg-panel p-5" onClick={(e) => e.stopPropagation()}>
            <button className="btn" onClick={() => { setModal(""); setEdit(null); }}>Close</button>
            {edit && <>
              <h2 className="font-semibold">{stage(edit.days_overdue)}: {edit.client}</h2>
              <textarea aria-label="Message" className="field h-40" value={msg} onChange={(e) => setMsg(e.target.value)} />
              {(["phone", "email"] as const).map((f) => <input key={f} className="field" placeholder={`Recipient ${f}`} value={to[f]} onChange={(e) => setTo({ ...to, [f]: e.target.value })} />)}
              <button className="go" disabled={busy} onClick={() => chase(edit, true)}>Approve and send</button>
            </>}
            {modal === "key" && <>
              <h2 className="font-semibold">Activate Pro</h2>
              <input type="password" className="field" placeholder="License key" value={key} onChange={(e) => setKey(e.target.value)} />
              <button className="go" onClick={verify}>Verify key</button>
              <p className="text-sm">{status}</p>
              <a className="block text-sm text-cash underline" href={process.env.NEXT_PUBLIC_UPGRADE_URL} target="_blank" rel="noreferrer">Get a Pro key on WhatsApp</a>
              <a className="go block text-center" href="/pricing">Subscribe to Pro</a>
            </>}
            {modal === "apps" && <>
              <h2 className="font-semibold">Integrations</h2>
              {[["gmail", "Gmail"], ["googlesheets", "Google Sheets"], ["googlecalendar", "Google Calendar"], ["whatsapp", "WhatsApp"]].map(([id, name]) => <button key={id} className="btn block w-full" disabled={busy} onClick={() => connect(id)}>Connect {name}</button>)}
              <input className="field" placeholder="WhatsApp phone number ID" value={cfg.phone_number_id} onChange={(e) => setCfg({ ...cfg, phone_number_id: e.target.value })} />
              <input className="field" placeholder="Google Sheet ID" value={cfg.sheet_id} onChange={(e) => setCfg({ ...cfg, sheet_id: e.target.value })} />
              <input className="field" placeholder="Your WhatsApp number for the weekly summary, e.g. 27821234567" value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} />
              <button className="btn block w-full" disabled={busy || !live} onClick={() => saveSummary(!owner.on)}>{owner.on ? "Turn weekly summary off" : "Turn weekly summary on"}</button>
              <textarea className="field h-28" placeholder="Price list, one item per line" value={cfg.price_list} onChange={(e) => setCfg({ ...cfg, price_list: e.target.value })} />
            </>}
          </div>
        </div>
      )}
    </main>
  );
}
