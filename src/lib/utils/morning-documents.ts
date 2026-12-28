// Pure helpers for documents pulled from Morning (Green Invoice).

export type MorningDocument = {
  id: string;
  kind: "request" | "receipt";
  number: string;
  date: string; // 'YYYY-MM-DD'
  clientName: string;
  amount: number;
  status: "open" | "done" | "cancelled";
  url: string | null;
};

// 20 = account, 300 = transaction invoice (payment request); 320/400/405 = receipts.
const REQUEST_TYPES = [20, 300];
const RECEIPT_TYPES = [320, 400, 405];
export const MORNING_TYPES = [...REQUEST_TYPES, ...RECEIPT_TYPES];

// From this date receipts come from Morning, so earlier ones that were typed in by hand
// are not counted twice toward the osek patur limit.
export const MORNING_RECEIPTS_FROM = "2027-01-01";

type Raw = Record<string, unknown>;
const obj = (value: unknown): Raw => (value && typeof value === "object" ? (value as Raw) : {});
const str = (value: unknown): string => (typeof value === "string" ? value : "");

// Returns null for a document we can't read or can't add up in shekels.
export function parseMorningDocument(value: unknown): MorningDocument | null {
  const raw = obj(value);
  const id = str(raw.id);
  const type = Number(raw.type);
  const date = (str(raw.documentDate) || str(raw.date)).slice(0, 10);
  const amount = Number(raw.amount ?? raw.total ?? NaN);
  const currency = str(raw.currency) || "ILS";
  const status = Number(raw.status ?? NaN);
  if (!id || !MORNING_TYPES.includes(type) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!Number.isFinite(amount) || !Number.isFinite(status) || currency !== "ILS") return null;

  const url = obj(raw.url);
  return {
    id,
    kind: REQUEST_TYPES.includes(type) ? "request" : "receipt",
    number: String(raw.number ?? ""),
    date,
    clientName: str(obj(raw.client).name) || str(raw.clientName) || "ללא שם",
    amount,
    // 0 open, 1 closed, 2 closed by hand, 3 cancels another document, 4 cancelled
    status: status === 0 ? "open" : status === 1 || status === 2 ? "done" : "cancelled",
    url: str(url.origin) || str(url.he) || null,
  };
}

const newestFirst = (a: MorningDocument, b: MorningDocument) => b.date.localeCompare(a.date);

export function receiptsForYear(documents: MorningDocument[], year: number): MorningDocument[] {
  return documents
    .filter((d) => d.kind === "receipt" && d.status !== "cancelled" && d.date.startsWith(`${year}-`))
    .sort(newestFirst);
}

export function countedTotal(receipts: MorningDocument[]): number {
  return receipts.filter((r) => r.date >= MORNING_RECEIPTS_FROM).reduce((sum, r) => sum + r.amount, 0);
}

export function paymentRequests(documents: MorningDocument[]) {
  const requests = documents.filter((d) => d.kind === "request" && d.status !== "cancelled").sort(newestFirst);
  return {
    open: requests.filter((r) => r.status === "open"),
    paid: requests.filter((r) => r.status === "done"),
  };
}
