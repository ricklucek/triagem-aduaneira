import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Clock3,
  Ellipsis,
  Eye,
  FileText,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import ScopeActivityDialog, {
  type ScopeActivityTarget,
} from "@/components/scope/ScopeActivityDialog";
import { scopeApi } from "@/lib/api/services/scopes";
import { canEditScope } from "@/lib/auth/scope-access";
import { cn } from "@/lib/utils";
import {
  cnpj,
  columns,
  localDay,
  monthsAgo,
  value,
  type Area,
  type Column,
  type Layout,
  type RecordRow,
} from "./model";

export function Identity({ row }: { row: RecordRow }) {
  return (
    <span className="flex min-w-0 items-center gap-3 text-left">
      <span className="hidden shrink-0 rounded-lg bg-action/8 p-2 text-action @4xl:block">
        <Building2 className="size-5" />
      </span>
      <span className="grid min-w-0 gap-0.5 leading-snug whitespace-normal wrap-anywhere">
        <span className="font-semibold">{value(row, "client")}</span>
        {row.alias?.trim() && (
          <span className="text-sm font-medium text-muted-foreground">
            {row.alias}
          </span>
        )}
        {row.cnpj && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {cnpj(row.cnpj)}
          </span>
        )}
      </span>
    </span>
  );
}
function Cell({ row, k, today }: { row: RecordRow; k: Column; today: string }) {
  const text = value(row, k);
  if (k === "status" || k === "active") {
    const tone =
      k === "active" ? (row.active ? "published" : "archived") : row.status;
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap",
          tone === "published"
            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : tone === "draft"
              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
              : "bg-muted text-muted-foreground",
        )}
      >
        <span className="size-1.5 rounded-full bg-current" />
        {text}
      </span>
    );
  }
  if (k === "date") {
    const old = row.date && localDay(row.date) <= monthsAgo(today, 6);
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 tabular-nums",
          old && "text-amber-700 dark:text-amber-300",
        )}
      >
        {old && (
          <Clock3
            className="size-3.5"
            aria-label="Sem atualização há 6 meses ou mais"
          />
        )}
        {text}
      </span>
    );
  }
  if (k === "manager" && row.manager && Object.keys(row.manager).length)
    return (
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground @5xl:flex"
        >
          {text
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")}
        </span>
        {text}
      </span>
    );
  return text;
}
type Props = {
  area: Area;
  layout: Layout;
  items: RecordRow[];
  admin: boolean;
  manage: boolean;
  tight: boolean;
  today: string;
  sort: (k: Column) => void;
  selected: Set<string>;
  pick: (rows: RecordRow[]) => void;
  refresh: () => Promise<void>;
};
const href = (area: Area, r: RecordRow) =>
  area === "clients" ? "/scope/clients/" + r.id : "/scope/view/" + r.id;

export function PageSelection({
  items,
  selected,
  pick,
}: Pick<Props, "items" | "selected" | "pick">) {
  const count = items.filter((row) => selected.has(row.id)).length;
  return (
    <input
      type="checkbox"
      aria-label="Selecionar esta página"
      ref={(node) => {
        if (node) node.indeterminate = count > 0 && count < items.length;
      }}
      checked={count > 0 && count === items.length}
      onChange={() => pick(items)}
    />
  );
}

export function Records({
  area,
  layout,
  items,
  admin,
  manage,
  tight,
  today,
  sort,
  selected,
  pick,
  refresh,
}: Props) {
  const router = useRouter();
  const [activity, setActivity] = useState<ScopeActivityTarget | null>(null);
  const [remove, setRemove] = useState<RecordRow | null>(null);
  const [busy, setBusy] = useState(false);
  const client = area === "clients";
  async function confirm() {
    if (!remove?.scopeId || busy) return;
    setBusy(true);
    try {
      await scopeApi.deleteScope(remove.scopeId);
      setRemove(null);
      await refresh();
      toast.success("Escopo excluído.");
    } catch {
      toast.error("Não foi possível excluir o escopo.");
    } finally {
      setBusy(false);
    }
  }
  const extras = layout.columns.filter((k) => k !== "client");
  function menu(r: RecordRow) {
    const inactive = r.status === "archived";
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Ações de " + r.client}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={href(area, r)}>
              <Eye />
              Visualizar {client ? "cliente" : "escopo"}
            </Link>
          </DropdownMenuItem>
          {client && r.scopeId && (
            <DropdownMenuItem asChild>
              <Link href={"/scope/view/" + r.scopeId}>
                <FileText />
                Ver escopo
              </Link>
            </DropdownMenuItem>
          )}
          {!client && r.clientId && (
            <DropdownMenuItem asChild>
              <Link href={"/scope/clients/" + r.clientId}>
                <Building2 />
                Ver cliente
              </Link>
            </DropdownMenuItem>
          )}
          {client && manage && !r.linked && (
            <DropdownMenuItem asChild>
              <Link href={"/scope/new?clientId=" + r.id}>
                <Plus />
                Criar escopo
              </Link>
            </DropdownMenuItem>
          )}
          {r.scopeId && canEditScope(r.status, r.canEdit, manage) && (
            <DropdownMenuItem asChild>
              <Link href={"/scope/" + r.scopeId + "?step=SOBRE_EMPRESA"}>
                <PenLine />
                Editar escopo
              </Link>
            </DropdownMenuItem>
          )}
          {admin && r.scopeId && r.status && (
            <DropdownMenuItem
              onSelect={() =>
                setActivity({
                  id: r.scopeId!,
                  label: r.alias || r.client || r.id,
                  status: r.status!,
                })
              }
            >
              {inactive ? <ArchiveRestore /> : <Archive />}
              {inactive ? "Reativar" : "Inativar"}
            </DropdownMenuItem>
          )}
          {!client && !inactive && manage && r.canEdit !== false && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setRemove(r)}
            >
              <Trash2 />
              Excluir escopo
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  const label = (k: Column) =>
    k === "status" && client ? "Escopo" : columns[k];
  return (
    <>
      <div className="overflow-x-auto">
        <table className="block w-full text-left text-sm @3xl:table">
          <thead className="hidden border-y bg-muted/40 text-xs text-muted-foreground @3xl:table-header-group">
            <tr>
              <th className="w-9 pl-4">
                <PageSelection items={items} selected={selected} pick={pick} />
              </th>
              {layout.columns.map((k) => {
                const Icon =
                  layout.sort !== k
                    ? ArrowUpDown
                    : layout.direction === "asc"
                      ? ArrowUp
                      : ArrowDown;
                return (
                  <th
                    key={k}
                    className="px-3 py-3"
                    aria-sort={
                      layout.sort === k
                        ? layout.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() => sort(k)}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-semibold whitespace-nowrap hover:text-foreground"
                    >
                      {label(k)}
                      <Icon size={14} />
                    </button>
                  </th>
                );
              })}
              <th aria-label="Ações" className="w-12" />
            </tr>
          </thead>
          <tbody className="block divide-y @3xl:table-row-group">
            {items.map((r) => (
              <tr
                key={r.id}
                onClick={(e) => {
                  if (
                    !(e.target as Element).closest(
                      "button,input,a,label,[role=menuitem]",
                    ) &&
                    !window.getSelection()?.toString()
                  )
                    router.push(href(area, r));
                }}
                className={cn(
                  "grid cursor-pointer grid-cols-[1.75rem_1fr_2.25rem] items-center gap-y-2 px-3 py-4 transition-colors hover:bg-muted/40 @3xl:table-row",
                  selected.has(r.id) && "bg-action/5",
                )}
              >
                <td className="@3xl:pl-4">
                  <input
                    aria-label={"Selecionar " + (r.client || r.id)}
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => pick([r])}
                  />
                </td>
                <td
                  className={cn(
                    "min-w-0 @3xl:w-[31%] @3xl:min-w-56 @3xl:px-3",
                    tight ? "@3xl:py-1.5" : "@3xl:py-3",
                  )}
                >
                  <Link
                    className="block hover:text-action"
                    href={href(area, r)}
                  >
                    <Identity row={r} />
                  </Link>
                </td>
                {extras.map((k) => (
                  <td
                    key={k}
                    className={cn(
                      "col-span-2 col-start-2 flex min-w-0 items-center justify-between gap-3 text-right wrap-anywhere @3xl:table-cell @3xl:px-3 @3xl:text-left",
                      ["services", "da", "ae", "manager"].includes(k) &&
                        "@3xl:min-w-36",
                    )}
                  >
                    <span className="text-xs text-muted-foreground @3xl:hidden">
                      {label(k)}
                    </span>
                    <Cell row={r} k={k} today={today} />
                  </td>
                ))}
                <td
                  className="col-start-3 row-start-1 @3xl:pr-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {menu(r)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ScopeActivityDialog
        key={activity?.id ?? "none"}
        target={activity}
        onClose={() => setActivity(null)}
        onSuccess={refresh}
      />
      <Dialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open && !busy) setRemove(null);
        }}
      >
        <DialogContent showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Excluir escopo</DialogTitle>
            <DialogDescription>
              Excluir o escopo de {remove?.client || remove?.id}? Esta ação não
              pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setRemove(null)}
            >
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={confirm}>
              {busy ? "Excluindo…" : "Confirmar exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
