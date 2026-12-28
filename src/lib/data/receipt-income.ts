import { cache } from "react";
import { getMorningData } from "@/lib/data/morning";
import { getReceiptsForPaymentMonth, getReceiptsForYear } from "@/lib/data/receipts";
import { receiptsForYear } from "@/lib/utils/morning-documents";

// Income by receipts. Hila issues every receipt in Morning, so Morning is the only source when it
// answers. Receipts typed in by hand are a fallback, never added on top, so nothing counts twice.
export type ReceiptIncome = { total: number; source: "morning" | "manual" | "manual-fallback" };

const sum = (rows: { amount: number }[]) => rows.reduce((acc, row) => acc + (Number(row.amount) || 0), 0);

export const getReceiptIncomeForYear = cache(async (year: number): Promise<ReceiptIncome> => {
  const morning = await getMorningData();
  if (morning.state === "ok") {
    return { total: sum(receiptsForYear(morning.documents, year)), source: "morning" };
  }
  return {
    total: sum(await getReceiptsForYear(year)),
    source: morning.state === "error" ? "manual-fallback" : "manual",
  };
});

// `month` is 'YYYY-MM'. Morning receipts count in the month they were issued.
export const getReceiptIncomeForMonth = cache(async (month: string): Promise<number> => {
  const morning = await getMorningData();
  if (morning.state === "ok") {
    return sum(receiptsForYear(morning.documents, Number(month.slice(0, 4))).filter((r) => r.date.startsWith(month)));
  }
  return sum(await getReceiptsForPaymentMonth(month));
});
