"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Filter,
  Loader2,
  Search,
  UsersRound,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import BulkEdit from "@/components/scope/operations/BulkEdit";
import {
  MAX_SELECTION,
  type BulkRow,
} from "@/components/scope/operations/bulk-update";
import useSWR from "swr";
import { usersApi } from "@/lib/api/services/users";
import {
  useBulkScopeCandidates,
  useBulkScopeUpdateOptions,
} from "@/lib/api/hooks/use-scope-api";

import type {
  BulkScopeCandidateFilters,
  BulkScopeUpdateField,
  BulkScopeCandidate,
} from "@/lib/api/types/scope-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { formatCNPJ } from "@/utils/format";

const PAGE_SIZE = 50;
const fieldShortLabels: Record<BulkScopeUpdateField, string> = {
  responsavel_comercial: "Comercial",
  analista_da_importacao: "DA Importação",
  analista_ae_importacao: "AE Importação",
  analista_da_exportacao: "DA Exportação",
  analista_ae_exportacao: "AE Exportação",
};

type PersonFilterKey =
  "commercialUserIds" | "analystDaUserIds" | "analystAeUserIds";

const personFilterGroups: Array<{
  key: PersonFilterKey;
  label: string;
  tagCode: string;
}> = [
  {
    key: "commercialUserIds",
    label: "Responsável comercial",
    tagCode: "comercial",
  },
  { key: "analystDaUserIds", label: "Analista DA", tagCode: "analista-da" },
  { key: "analystAeUserIds", label: "Analista AE", tagCode: "analista-ae" },
];

export default function BulkScopeUpdatePage() {
  const session = useAuthSession();

  if (!session) {
    return (
      <main className="flex w-full items-center justify-center p-6 text-sm text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Validando acesso...
      </main>
    );
  }

  return <BulkScopeUpdateWorkflow />;
}

function BulkScopeUpdateWorkflow() {
  const [editing, setEditing] = useState(false);
  const [queryInput, setQueryInput] = useState("");
  const [filters, setFilters] = useState<BulkScopeCandidateFilters>({
    limit: PAGE_SIZE,
    offset: 0,
  });
  const [selection, setSelection] = useState<BulkRow[]>([]);
  const selectedIds = selection.map((row) => row.id);
  const candidates = useBulkScopeCandidates(filters);
  const options = useBulkScopeUpdateOptions();
  const responsibles = useSWR("users:responsibles", usersApi.listResponsibles);
  const items = candidates.data?.items ?? [];
  const total = candidates.data?.total ?? 0;
  const page = Math.floor((filters.offset ?? 0) / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageIds = items.map((item) => item.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const selectedPersonCount = personFilterGroups.reduce(
    (totalSelected, group) => totalSelected + (filters[group.key]?.length ?? 0),
    0,
  );
  const selectedPeople = useMemo(
    () =>
      personFilterGroups.flatMap((group) =>
        (filters[group.key] ?? []).map((userId) => ({
          group,
          user: responsibles.data?.find((item) => item.id === userId),
          userId,
        })),
      ),
    [filters, responsibles.data],
  );

  const assignmentColumns = useMemo(
    () => options.data?.fields.map((item) => item.value) ?? [],
    [options.data?.fields],
  );

  function applyFilters(next?: Partial<BulkScopeCandidateFilters>) {
    setFilters((current) => ({
      ...current,
      ...next,
      q: queryInput.trim() || undefined,
      limit: PAGE_SIZE,
      offset: 0,
    }));
  }

  function toggle(records: BulkScopeCandidate[]) {
    const ids = records.map((row) => row.id);
    const others = selection.filter((row) => !ids.includes(row.id));
    if (ids.every((id) => selectedIds.includes(id))) {
      setSelection(others);
      return;
    }
    if (others.length + records.length > MAX_SELECTION) {
      toast.error(`Selecione no máximo ${MAX_SELECTION} escopos por operação.`);
      return;
    }
    setSelection([
      ...others,
      ...records.map((scope) => ({
        id: scope.id,
        client: scope.clientName ?? "",
        alias: scope.clientShortName,
        cnpj: scope.clientCnpj,
        status: scope.status,
      })),
    ]);
  }

  function togglePersonFilter(key: PersonFilterKey, userId: string) {
    setFilters((current) => {
      const selected = current[key] ?? [];
      const next = selected.includes(userId)
        ? selected.filter((id) => id !== userId)
        : [...selected, userId];
      return {
        ...current,
        [key]: next.length ? next : undefined,
        offset: 0,
      };
    });
  }

  return (
    <main className="w-full min-w-0 overflow-y-auto p-4 md:p-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight">
              Alteração em massa de escopos
            </h1>
            <p className="text-sm text-muted-foreground">
              Pesquise, filtre e revise os escopos antes de aplicar uma
              atribuição coletiva.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/scope/list">
              <ArrowLeft /> Voltar para escopos
            </Link>
          </Button>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="size-5" /> Filtros dos escopos
              </CardTitle>
              <CardDescription>
                Somente escopos publicados são exibidos. A pesquisa considera
                razão social, nome resumido, CNPJ e todo o conteúdo preenchido,
                sem separar importação e exportação.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    value={queryInput}
                    onChange={(event) => setQueryInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") applyFilters();
                    }}
                    aria-label="Pesquisar escopos publicados"
                    placeholder="Ex.: madeira Curitiba importação"
                    className="pl-9"
                  />
                </div>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-between md:min-w-56"
                    >
                      <span className="flex items-center gap-2">
                        <UsersRound className="size-4" />
                        Pessoas
                        {selectedPersonCount ? ` (${selectedPersonCount})` : ""}
                      </span>
                      <ChevronDown className="size-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 p-3">
                    <div className="max-h-96 space-y-4 overflow-y-auto">
                      {personFilterGroups.map((group) => {
                        const groupUsers = (responsibles.data ?? []).filter(
                          (user) =>
                            user.tags.some((tag) => tag.code === group.tagCode),
                        );
                        return (
                          <div key={group.key} className="space-y-2">
                            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              {group.label}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {groupUsers.map((user) => {
                                const selected =
                                  filters[group.key]?.includes(user.id) ??
                                  false;
                                return (
                                  <button
                                    key={user.id}
                                    type="button"
                                    onClick={() =>
                                      togglePersonFilter(group.key, user.id)
                                    }
                                    aria-pressed={selected}
                                  >
                                    <Badge
                                      variant={selected ? "default" : "outline"}
                                      className="cursor-pointer"
                                    >
                                      {selected ? (
                                        <Check className="size-3" />
                                      ) : null}
                                      {user.nome}
                                    </Badge>
                                  </button>
                                );
                              })}
                              {!responsibles.isLoading && !groupUsers.length ? (
                                <span className="text-xs text-muted-foreground">
                                  Nenhum usuário cadastrado.
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
                <Button onClick={() => applyFilters()}>
                  <Search /> Pesquisar
                </Button>
              </div>
              {selectedPeople.length ? (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  {selectedPeople.map(({ group, user, userId }) => (
                    <Badge
                      key={`${group.key}:${userId}`}
                      variant="secondary"
                      className="gap-1.5 py-1"
                    >
                      <span className="text-muted-foreground">
                        {group.label}:
                      </span>
                      {user?.nome ?? "Usuário"}
                      <button
                        type="button"
                        onClick={() => togglePersonFilter(group.key, userId)}
                        aria-label={`Remover filtro ${user?.nome ?? "de usuário"}`}
                        className="rounded-full hover:bg-background/70"
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setFilters((current) => ({
                        ...current,
                        commercialUserIds: undefined,
                        analystDaUserIds: undefined,
                        analystAeUserIds: undefined,
                        offset: 0,
                      }))
                    }
                  >
                    Limpar pessoas
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Escopos encontrados</CardTitle>
                  <CardDescription>
                    {total} resultado(s) · {selectedIds.length} selecionado(s)
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggle(items)}
                    disabled={
                      candidates.isLoading ||
                      !!candidates.error ||
                      !items.length
                    }
                  >
                    {allPageSelected ? "Desmarcar página" : "Selecionar página"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelection([])}
                    disabled={!selectedIds.length}
                  >
                    Limpar seleção
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-0">
              {candidates.isLoading ? (
                <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Carregando
                  escopos...
                </div>
              ) : candidates.error ? (
                <div className="p-8 text-center text-sm text-destructive">
                  Não foi possível carregar os escopos.
                </div>
              ) : !items.length ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  Nenhum escopo corresponde aos filtros informados.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Operação</TableHead>
                      <TableHead>Responsáveis atuais</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((scope) => {
                      const selected = selectedIds.includes(scope.id);
                      return (
                        <TableRow
                          key={scope.id}
                          data-state={selected ? "selected" : undefined}
                        >
                          <TableCell>
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={selected}
                              onChange={() => toggle([scope])}
                              aria-label={`Selecionar ${scope.clientName ?? scope.id}`}
                            />
                          </TableCell>
                          <TableCell className="min-w-64 whitespace-normal">
                            <div className="font-medium">
                              {scope.clientName ?? "Cliente sem nome"}
                            </div>
                            {scope.clientShortName ? (
                              <div className="text-xs text-muted-foreground">
                                {scope.clientShortName}
                              </div>
                            ) : null}
                            <div className="text-xs text-muted-foreground">
                              {scope.clientCnpj
                                ? formatCNPJ(scope.clientCnpj)
                                : "CNPJ não informado"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {scope.operations.map((operation) => (
                                <Badge key={operation} variant="outline">
                                  {operation === "IMPORTACAO"
                                    ? "Importação"
                                    : "Exportação"}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="min-w-72 whitespace-normal">
                            <div className="space-y-1 text-xs">
                              {assignmentColumns.map((column) => {
                                const names =
                                  scope.assignments[column]?.map(
                                    (user) => user.name,
                                  ) ?? [];
                                if (!names.length) return null;
                                return (
                                  <div key={column}>
                                    <span className="font-medium">
                                      {fieldShortLabels[column]}:
                                    </span>{" "}
                                    {names.join(", ")}
                                  </div>
                                );
                              })}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
              <div className="flex flex-col gap-3 border-t px-6 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-muted-foreground">
                  Página {page} de {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() =>
                      setFilters((current) => ({
                        ...current,
                        offset: Math.max(0, (current.offset ?? 0) - PAGE_SIZE),
                      }))
                    }
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setFilters((current) => ({
                        ...current,
                        offset: (current.offset ?? 0) + PAGE_SIZE,
                      }))
                    }
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              disabled={!selectedIds.length}
              onClick={() => setEditing(true)}
            >
              Alterar em massa ({selectedIds.length}) <ArrowRight />
            </Button>
          </div>
        </div>

        {editing && (
          <BulkEdit
            rows={selection}
            onClose={(executed) => {
              setEditing(false);
              if (executed) {
                setSelection([]);
                void candidates.mutate();
              }
            }}
          />
        )}
      </div>
    </main>
  );
}
