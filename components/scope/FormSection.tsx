import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function FormSection({
  title,
  icon: Icon,
  actions,
  children,
}: {
  title: string;
  icon: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4 rounded-xl bg-zinc-100 p-4 dark:bg-white/[0.06]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" /> {title}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  );
}
