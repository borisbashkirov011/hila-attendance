import { getReceiptIncomeForYear } from "@/lib/data/receipt-income";
import TaxProgressBar from "@/components/TaxProgressBar";

export default async function IncomeSummaryWidget() {
  const year = new Date().getFullYear();
  const { total, source } = await getReceiptIncomeForYear(year);

  return <TaxProgressBar currentTotal={total} year={year} source={source} />;
}
