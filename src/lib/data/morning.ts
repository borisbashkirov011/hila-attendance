import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { toDateOnlyString } from "@/lib/utils/payment-dates";
import { MORNING_TYPES, parseMorningDocument, type MorningDocument } from "@/lib/utils/morning-documents";

// Read-only access to Hila's Morning (Green Invoice) account.
// The Best plan allows about 500 API calls a month, so results are kept for four hours.
export const MORNING_CACHE_TAG = "morning";
const REVALIDATE_SECONDS = 4 * 60 * 60;
const PAGE_SIZE = 100;
const MAX_PAGES = 5;
const LOOKBACK_DAYS = 180; // keeps last year's unpaid requests visible in January

const API_URL = process.env.MORNING_API_URL || "https://api.greeninvoice.co.il/api/v1";
const TOKEN_URL = process.env.MORNING_TOKEN_URL || "https://api.morning.co/idp/v1/oauth/token";

export type MorningData = {
  state: "off" | "ok" | "error";
  documents: MorningDocument[];
  skipped: number; // documents we could not read, or not in shekels
  fetchedAt: string | null;
};

async function postJson(url: string, body: unknown, token?: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Morning ${new URL(url).pathname}: ${res.status}`);
  return res.json();
}

// `keyId` is only here to be part of the cache key, so a new key never shows old data.
const fetchDocuments = unstable_cache(
  async (fromDate: string, toDate: string, keyId: string) => {
    const auth = await postJson(TOKEN_URL, {
      grant_type: "client_credentials",
      client_id: keyId,
      client_secret: process.env.MORNING_API_SECRET,
    });
    const token = auth.accessToken ?? auth.access_token;
    if (typeof token !== "string") throw new Error("Morning: no access token in response");

    const documents = new Map<string, MorningDocument>();
    let seen = 0;
    let page: number | undefined;
    let complete = false;
    for (let i = 0; i < MAX_PAGES && !complete; i++) {
      const result = await postJson(
        `${API_URL}/documents/search`,
        { ...(page === undefined ? {} : { page }), pageSize: PAGE_SIZE, type: MORNING_TYPES, fromDate, toDate },
        token
      );
      if (!Array.isArray(result.items)) throw new Error("Morning: unexpected search response");
      for (const item of result.items) {
        const parsed = parseMorningDocument(item);
        if (parsed) documents.set(parsed.id, parsed);
      }
      seen += result.items.length;
      const total = Number(result.total);
      complete = result.items.length === 0 || (Number.isFinite(total) ? seen >= total : result.items.length < PAGE_SIZE);
      // Continue from the page number Morning reports, whether it counts from 0 or 1.
      page = Number(result.page ?? page ?? 1) + 1;
    }
    if (!complete) throw new Error("Morning: too many documents to read");

    const skipped = seen - documents.size;
    if (skipped > 0) console.error(`Morning: skipped ${skipped} of ${seen} documents`);
    return { documents: [...documents.values()], skipped, fetchedAt: new Date().toISOString() };
  },
  ["morning-documents"],
  { revalidate: REVALIDATE_SECONDS, tags: [MORNING_CACHE_TAG] }
);

// Never throws: when Morning is down the rest of the app keeps working.
export const getMorningData = cache(async (): Promise<MorningData> => {
  const keyId = process.env.MORNING_API_ID;
  if (!keyId || !process.env.MORNING_API_SECRET) {
    return { state: "off", documents: [], skipped: 0, fetchedAt: null };
  }
  const now = new Date();
  const yearStart = `${now.getFullYear()}-01-01`;
  const lookback = toDateOnlyString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - LOOKBACK_DAYS));
  try {
    const data = await fetchDocuments(
      // Rounded to the month, so the cache key does not change every day.
      lookback < yearStart ? `${lookback.slice(0, 7)}-01` : yearStart,
      `${now.getFullYear()}-12-31`,
      keyId
    );
    return { state: "ok", ...data };
  } catch (error) {
    console.error("getMorningData error:", error);
    return { state: "error", documents: [], skipped: 0, fetchedAt: null };
  }
});
