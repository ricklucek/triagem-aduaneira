import {
  Archive,
  BadgeCheck,
  ChevronRight,
  Files,
  FilePlus2,
  FilePenLine,
  RotateCcw,
  Paperclip,
  UsersRound,
  Trash2,
  Tag,
  ArchiveRestore,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuditEvent } from "@/lib/api/types/audit-api";
import { formatDay, localDay } from "@/components/scope/directory/model";
import { actionLabel, groupByDay, recentDays } from "./history-model";

const time = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  timeStyle: "short",
});

const scopeIcons: Record<string, typeof FilePenLine> = {
  "scope.created": FilePlus2,
  "scope.published": BadgeCheck,
  "scope.deleted": Trash2,
  "scope.deactivated": Archive,
  "scope.reactivated": ArchiveRestore,
  "scope.reversed": RotateCcw,
  "scope.bulk_updated": Files,
  "scope.attachment_uploaded": Paperclip,
  "scope.attachment_deleted": Paperclip,
};
function actionStyle(action: string) {
  const icon = action.startsWith("user_tag.")
    ? Tag
    : action.startsWith("user.")
      ? UsersRound
      : (scopeIcons[action] ?? FilePenLine);
  const color = /deleted|deactivated/.test(action)
    ? "bg-casco-red/10 text-casco-red dark:text-red-300"
    : /published|created|activated/.test(action)
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : /bulk_updated|reversed/.test(action)
        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300";
  return { icon, color };
}

export function EventList({
  items,
  onOpen,
}: {
  items: AuditEvent[];
  onOpen: (event: AuditEvent) => void;
}) {
  const today = localDay(new Date().toISOString());
  const yesterday = recentDays(2).dateFrom;
  return groupByDay(items).map(([day, events]) => (
    <section key={day} className="border-t">
      <h2 className="flex items-center gap-2 bg-muted/50 px-4 py-2.5 text-xs font-semibold text-muted-foreground @lg:px-5">
        <CalendarDays className="size-3.5" />
        {day === today ? "Hoje · " : day === yesterday ? "Ontem · " : ""}
        {formatDay(day)}
      </h2>
      <ul className="divide-y">
        {events.map((event) => {
          const { icon: Icon, color } = actionStyle(event.action);
          const name = event.actor.name || event.actor.email || "Sistema";
          const target =
            event.affectedCount > 1
              ? event.title
              : event.targetLabel || event.title;
          return (
            <li key={event.id}>
              <button
                type="button"
                onClick={() => onOpen(event)}
                className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-4 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @lg:px-5 @3xl:grid-cols-[3rem_auto_minmax(0,1fr)_minmax(9rem,0.55fr)_auto] @3xl:gap-x-4"
              >
                <time
                  dateTime={event.createdAt}
                  className="col-start-3 row-start-1 text-xs tabular-nums text-muted-foreground @3xl:col-start-1 @3xl:text-sm"
                >
                  {time.format(new Date(event.createdAt))}
                </time>
                <span
                  className={cn(
                    "col-start-1 row-start-1 grid size-9 place-items-center rounded-xl @3xl:col-start-2",
                    color,
                  )}
                >
                  <Icon className="size-[1.125rem]" />
                </span>
                <span className="col-start-2 row-start-1 grid min-w-0 justify-items-start gap-1 @3xl:col-start-3">
                  <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                    {actionLabel(event.action)}
                    {event.reversed && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        Revertido
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-left text-muted-foreground wrap-anywhere">
                    {target}
                  </span>
                  {(event.operationId || event.affectedCount > 1) && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {event.affectedCount}{" "}
                      {event.affectedCount === 1 ? "registro" : "registros"}
                      {event.operationId ? " · Operação agrupada" : ""}
                    </span>
                  )}
                </span>
                <span className="col-start-2 row-start-2 flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground @3xl:col-start-4 @3xl:row-start-1 @3xl:text-sm @3xl:text-foreground">
                  <span
                    aria-hidden
                    className="hidden size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground @3xl:grid"
                  >
                    {name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((s) => s[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <span className="grid min-w-0">
                    <span className="truncate">{name}</span>
                    {event.actor.email && (
                      <span className="hidden truncate text-xs text-muted-foreground @3xl:inline">
                        {event.actor.email}
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="col-start-3 row-start-2 size-4 justify-self-end text-muted-foreground group-hover:text-action @3xl:col-start-5 @3xl:row-start-1"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
