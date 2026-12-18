export type Action = "verify_key" | "get_auth_url" | "chase_invoice" | "extract_and_quote" | "market_radar" | "natural_language_command" | "read_invoices" | "drafts_list" | "drafts_save" | "drafts_delete" | "summary_settings";

export class ProError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function callPro<T = unknown>(action: Action, payload: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.NEXT_PUBLIC_PRO_API_URL;
  if (!url) throw new ProError(0, "Pro API URL is not configured");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-license-key": localStorage.getItem("pl_license") ?? "" },
    body: JSON.stringify({ ...payload, action }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ProError(res.status, body.error ?? "Request failed");
  return body as T;
}
