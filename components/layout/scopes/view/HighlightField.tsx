import { MessageSquareText } from "lucide-react";

export function HighlightField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode | null;
}) {
  if (value == null || value === false || value === "") return null;

  return (
    <div
      data-export-field
      data-export-label={label}
      data-export-value={typeof value === "string" ? value : undefined}
      className="min-w-0 break-inside-avoid rounded-xl bg-amber-50 px-3.5 py-3 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100"
    >
      <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
        <MessageSquareText aria-hidden="true" className="size-4 shrink-0" />
        {label}
      </div>
      <div className="whitespace-pre-line text-sm font-medium wrap-anywhere">
        {value}
      </div>
    </div>
  );
}
