import type { ReceiptIncome } from "@/lib/data/receipt-income";
import { formatCurrency } from "@/lib/utils/format";
import { isOsekPaturLimitKnown, osekPaturLimit } from "@/lib/utils/osek-patur";

const SOURCE_LABELS: Record<ReceiptIncome["source"], string> = {
  morning: "לפי הקבלות במורנינג",
  manual: "לפי הקבלות שהוזנו כאן",
  "manual-fallback": "מורנינג לא זמינה כרגע. הסכום הוא רק לפי קבלות שהוזנו כאן ידנית",
};

export default function TaxProgressBar({
  currentTotal,
  year,
  source,
}: {
  currentTotal: number;
  year: number;
  source: ReceiptIncome["source"];
}) {
  const limit = osekPaturLimit(year);
  const percentage = Math.min((currentTotal / limit) * 100, 100);
  const remaining = Math.max(limit - currentTotal, 0);

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-col gap-1 text-sm text-zinc-700 dark:text-zinc-300">
        <span className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
          סה״כ הכנסות {year}: {formatCurrency(currentTotal)}
        </span>
        <span className="text-zinc-500 dark:text-zinc-400">
          מתוך {formatCurrency(limit)} (תקרת עוסק פטור{isOsekPaturLimitKnown(year) ? ` ${year}` : ", לפי השנה הקודמת"})
        </span>
      </div>

      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <span className="text-sm text-zinc-600 dark:text-zinc-400">
        נותר עד התקרה: {formatCurrency(remaining)}
      </span>
      <span
        className={`text-xs ${
          source === "manual-fallback" ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"
        }`}
      >
        {SOURCE_LABELS[source]}
      </span>
    </div>
  );
}
