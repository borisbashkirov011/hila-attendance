import type { MorningData } from "@/lib/data/morning";
import { refreshMorningAction } from "@/lib/actions/morning";
import {
  paymentRequests,
  receiptsForYear,
  type MorningDocument,
} from "@/lib/utils/morning-documents";
import { formatCurrency, formatDate } from "@/lib/utils/format";

function Rows({ documents, empty }: { documents: MorningDocument[]; empty: string }) {
  if (documents.length === 0) {
    return <p className="text-sm text-zinc-500 dark:text-zinc-400">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {documents.map((doc) => (
        <li
          key={doc.id}
          className="flex items-center justify-between gap-3 rounded-md border border-black/10 px-3 py-2 text-sm dark:border-white/10"
        >
          <span className="text-zinc-500 dark:text-zinc-400">{formatDate(doc.date)}</span>
          <span className="min-w-0 flex-1 truncate text-zinc-900 dark:text-zinc-50">{doc.clientName}</span>
          <span className="text-zinc-900 dark:text-zinc-50">{formatCurrency(doc.amount)}</span>
          {doc.url && (
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline dark:text-blue-400"
            >
              מסמך
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

// Payment requests and receipts from Morning. Hidden until the API key is set.
export default function MorningSection({ data, year }: { data: MorningData; year: number }) {
  if (data.state === "off") return null;

  const { open } = paymentRequests(data.documents);
  const receipts = receiptsForYear(data.documents, year);
  const openTotal = open.reduce((sum, doc) => sum + doc.amount, 0);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">ממורנינג</h2>
        <form action={refreshMorningAction}>
          <button
            type="submit"
            className="flex h-9 items-center justify-center rounded-md border border-black/10 px-3 text-xs font-medium text-zinc-700 dark:border-white/20 dark:text-zinc-300"
          >
            רענון
          </button>
        </form>
      </div>

      {data.state === "error" ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          לא הצלחתי לקבל נתונים ממורנינג, ולכן הסכומים כרגע הם רק לפי קבלות שהוזנו ידנית.
        </p>
      ) : (
        <>
          {data.skipped > 0 && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {data.skipped === 1 ? "מסמך אחד ממורנינג לא נכלל" : `${data.skipped} מסמכים ממורנינג לא נכללים`} כאן, למשל בגלל מטבע זר.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              מחכות לתשלום{open.length > 0 ? ` · ${formatCurrency(openTotal)}` : ""}
            </h3>
            <Rows documents={open} empty="אין בקשות תשלום פתוחות." />
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">קבלות ממורנינג ({year})</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              ההכנסות ותקרת עוסק פטור מחושבות מהקבלות האלה. אין צורך להוסיף אותן גם ידנית.
            </p>
            <Rows documents={receipts} empty="אין עדיין קבלות השנה." />
          </div>
        </>
      )}
    </section>
  );
}
