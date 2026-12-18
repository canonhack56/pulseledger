"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Welcome() {
  const [key, setKey] = useState("");
  const [note, setNote] = useState("Confirming your payment");
  useEffect(() => {
    const reference = new URLSearchParams(location.search).get("reference");
    let tries = 0, done = false;
    const check = async () => {
      const r = await fetch(process.env.NEXT_PUBLIC_BILLING_URL!, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "claim", reference }) }).catch(() => null);
      if (r?.ok) {
        const { license_key } = await r.json();
        localStorage.setItem("pl_license", license_key);
        setKey(license_key); setNote("Payment confirmed. Keep this key safe."); done = true;
      } else if (++tries >= 10) { setNote("We could not show your key. Check your email or contact support."); done = true; }
      if (!done) timer = setTimeout(check, 3000);
    };
    let timer = setTimeout(check, 0);
    return () => { done = true; clearTimeout(timer); };
  }, []);
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <p aria-live="polite">{note}</p>
      {key && <code className="panel block break-all">{key}</code>}
      <Link className="go inline-block" href="/">Open dashboard</Link>
    </main>
  );
}
