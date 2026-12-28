import { getReceiptsForYear } from "@/lib/data/receipts";
import { getMorningData } from "@/lib/data/morning";
import { countedTotal, receiptsForYear } from "@/lib/utils/morning-documents";
import TaxProgressBar from "@/components/TaxProgressBar";

export default async function IncomeSummaryWidget() {
  const year = new Date().getFullYear();
  const [receipts, morning] = await Promise.all([getReceiptsForYear(year), getMorningData()]);

  const actualIncome = receipts.reduce(
    (sum, receipt) => sum + (Number(receipt.amount) || 0),
    countedTotal(receiptsForYear(morning.documents, year))
  );

  return <TaxProgressBar currentTotal={actualIncome} />;
}
