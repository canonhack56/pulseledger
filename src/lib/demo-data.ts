export const zar = (n: number) => "R " + Math.round(n).toLocaleString("en-ZA");

export const invoices = [
  { number: "INV-1042", client: "Mokoena Logistics", amount_zar: 48500, days_overdue: 41, score: 58 },
  { number: "INV-1057", client: "Van Wyk Dental", amount_zar: 12750, days_overdue: 19, score: 81 },
  { number: "INV-1061", client: "Naidoo Properties", amount_zar: 27900, days_overdue: 8, score: 92 },
  { number: "INV-1066", client: "Dlamini Catering", amount_zar: 6400, days_overdue: 4, score: 95 },
];
export const leads = [
  { name: "Thandi Khumalo", contact: "WhatsApp", scope: "Geyser replacement, 150 L", amount_zar: 14800, proposed_slot: "Thu 09:00", reply: "Hi Thandi, we can replace your 150 L geyser for R 14 800. Does Thursday at 09:00 suit you?" },
  { name: "Pieter Botha", contact: "Email", scope: "Office plumbing maintenance", amount_zar: 8200, proposed_slot: "Fri 11:00", reply: "Hi Pieter, the maintenance visit is R 8 200. We have Friday at 11:00 open." },
  { name: "Ayesha Patel", contact: "Email", scope: "Burst pipe repair and leak test", amount_zar: 4350, proposed_slot: "Wed 14:00", reply: "Hi Ayesha, the repair and leak test come to R 4 350. We can be there Wednesday at 14:00." },
];
export const radar = [
  { metric: "Call-out fee", you: "R 450", market: "R 550", advice: "Raise to R 520 and keep it redeemable against the job." },
  { metric: "Geyser replacement", you: "R 14 800", market: "R 15 600", advice: "Add a warranty tier at R 15 400." },
  { metric: "First reply time", you: "3 h 10 min", market: "55 min", advice: "Auto-acknowledge new enquiries within 5 minutes." },
];
export const kpis = [
  { label: "Cash collected this month", value: zar(186400), data: [40, 62, 90, 118, 141, 186] },
  { label: "Recoverable overdue", value: zar(95550), data: [130, 122, 118, 109, 101, 96] },
  { label: "Unquoted hot leads", value: zar(27350), data: [8, 14, 11, 19, 22, 27] },
  { label: "Win and collection rate", value: "68%", data: [51, 55, 58, 61, 66, 68] },
  { label: "Admin hours saved", value: "41 h", data: [6, 12, 19, 26, 33, 41] },
];
export const traces = [
  "[MCP: GMAIL_FETCH] 7 unread messages, 3 look like quote requests",
  "[AI] INV-1042 is 41 days overdue: drafted a final notice",
  "[MCP: CALENDAR_SLOTS] Thursday 09:00 is free",
  "[MCP: SHEETS_UPSERT] 3 leads added to the pipeline",
  "[MCP: WHATSAPP_DISPATCH] Draft waiting for your approval",
];
