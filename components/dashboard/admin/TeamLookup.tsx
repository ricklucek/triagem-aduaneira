"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  FileText,
  Search,
} from "lucide-react";
import {
  useAdminClientsByUser,
  useAdminScopesByUser,
} from "@/lib/api/hooks/use-dashboards";
import { normalize } from "@/components/scope/directory/model";
import type { useDirectoryRows } from "@/components/scope/directory/use-directory-rows";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import Portfolio from "./Portfolio";
import { panelLabels } from "../preferences";

const links = {
  responsible: "Responsável comercial",
  analista_da: "Analista DA",
  analista_ae: "Analista AE",
  created_by: "Criado por",
};
type Options = {
  tagId?: string;
  directory: ReturnType<typeof useDirectoryRows>;
};
type Lookup = Options & { clients: boolean; scopes: boolean };
type Mode = Options & { clients: boolean };
type Group = Mode & { groupBy: string };

export default function TeamLookup({ scopes, clients, ...options }: Lookup) {
  const [tab, setTab] = useState("scopes");
  if (!scopes || !clients) {
    return (
      <section className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
        <h3 className="px-5 pt-4 font-semibold">
          {clients ? panelLabels.clientsBySector : panelLabels.scopesBySector}
        </h3>
        <LookupPanel key={String(clients)} {...options} clients={clients} />
      </section>
    );
  }

  return (
    <Tabs
      aria-label="Consulta da equipe"
      value={tab}
      onValueChange={setTab}
      className="min-w-0 gap-0 overflow-hidden rounded-2xl border bg-card shadow-xs"
    >
      <TabsList
        aria-label="Atribuições da equipe"
        className="mx-3 mt-3 grid w-auto grid-cols-2 group-data-[orientation=horizontal]/tabs:h-auto @2xl:mx-5 @2xl:mt-4 @2xl:w-fit"
      >
        <TabsTrigger
          value="scopes"
          className="min-h-9 whitespace-normal data-[state=active]:bg-card data-[state=active]:text-action"
        >
          <FileText className="hidden @lg:block" />
          {panelLabels.scopesBySector}
        </TabsTrigger>
        <TabsTrigger
          value="clients"
          className="min-h-9 whitespace-normal data-[state=active]:bg-card data-[state=active]:text-action"
        >
          <Building2 className="hidden @lg:block" />
          {panelLabels.clientsBySector}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="scopes">
        <LookupPanel {...options} clients={false} />
      </TabsContent>
      <TabsContent value="clients">
        <LookupPanel {...options} clients />
      </TabsContent>
    </Tabs>
  );
}

function LookupPanel(props: Mode) {
  const [groupBy, setGroupBy] = useState(
    props.clients ? "analista_da" : "responsible",
  );
  const [search, setSearch] = useState("");
  const group = { ...props, groupBy, search };
  const key = [props.tagId, groupBy].join(":");
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b px-3 py-3 @2xl:px-5">
        <label className="relative min-w-0 basis-full @lg:max-w-96 @lg:flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar pessoa na equipe"
            placeholder="Buscar por nome ou e-mail"
            className="rounded-lg pl-9"
          />
        </label>
        <select
          aria-label="Vínculo com o escopo"
          value={groupBy}
          className="h-9 w-full min-w-0 rounded-lg border bg-card px-2 text-sm @lg:w-auto"
          onChange={(e) => {
            setGroupBy(e.target.value);
            setSearch("");
          }}
        >
          {Object.entries(links)
            .filter(([id]) => !props.clients || id.startsWith("analista_"))
            .map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
        </select>
      </div>
      {props.clients ? (
        <Analysts key={key} {...group} />
      ) : (
        <Owners key={key} {...group} />
      )}
    </>
  );
}

type SearchGroup = Group & { search: string };
function Analysts(props: SearchGroup) {
  const { groupBy, tagId } = props;
  const results = useAdminClientsByUser({
    status: "published",
    groupBy,
    tagId,
  });
  return <People {...props} results={results} />;
}

function Owners(props: SearchGroup) {
  const { groupBy, tagId } = props;
  const results = useAdminScopesByUser({ status: "published", groupBy, tagId });
  return <People {...props} results={results} />;
}

type Users =
  | ReturnType<typeof useAdminClientsByUser>
  | ReturnType<typeof useAdminScopesByUser>;
function People({
  results,
  search,
  clients,
  ...props
}: SearchGroup & { results: Users }) {
  const [selected, select] = useState<string>();
  const [opened, setOpened] = useState(false);
  const term = normalize(search.trim());
  const people = (results.data?.items ?? []).filter((person) =>
    normalize([person.userName, person.userEmail].join(" ")).includes(term),
  );
  const active = people.find((p) => p.userId === selected) ?? people[0];
  if (results.isLoading)
    return (
      <div className="grid gap-3 p-5" role="status">
        <span className="sr-only">Carregando equipe…</span>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    );
  if (results.error)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-center gap-3 p-6 text-sm"
      >
        Não foi possível consultar a equipe.
        <Button
          variant="outline"
          size="sm"
          onClick={() => void results.mutate()}
        >
          Tentar novamente
        </Button>
      </div>
    );
  if (!active)
    return (
      <p
        role="status"
        className="py-10 text-center text-sm text-muted-foreground"
      >
        Nenhuma pessoa encontrada para esta busca.
      </p>
    );

  return (
    <div className="grid min-w-0 grid-cols-1 @4xl:grid-cols-[minmax(16rem,0.85fr)_minmax(0,1.55fr)]">
      <div
        className={cn("min-w-0 @4xl:block @4xl:border-r", opened && "hidden")}
      >
        <div className="flex items-center justify-between px-5 py-3 text-xs font-medium text-muted-foreground">
          <span>Equipe ({people.length})</span>
          <span>{clients ? "Clientes" : "Escopos"}</span>
        </div>
        <div key={term} className="max-h-[26rem] overflow-y-auto px-2 pb-2">
          {people.map((person) => {
            const count =
              "totalClients" in person
                ? person.totalClients
                : person.totalScopes;
            const names = person.userName.trim().split(/\s+/);
            const initials = (
              names[0].slice(0, 1) +
              (names.length > 1 ? names[names.length - 1].slice(0, 1) : "")
            ).toUpperCase();
            const detail =
              person.userTags?.map((t) => t.name).join(" · ") ||
              person.userSetor ||
              person.userEmail;
            return (
              <button
                key={person.userId}
                type="button"
                aria-pressed={active.userId === person.userId}
                onClick={() => {
                  select(person.userId);
                  setOpened(true);
                }}
                className="group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:bg-action/8 aria-pressed:text-action"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium group-aria-pressed:bg-action/10">
                  {initials}
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="font-semibold wrap-anywhere">
                    {person.userName}
                  </span>
                  <span className="text-xs text-muted-foreground wrap-anywhere">
                    {detail}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{count}</span>
                <ChevronRight className="size-4 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
      <div className={cn("min-w-0 @4xl:block", !opened && "hidden")}>
        <Button
          className="mt-2 ml-2 @4xl:hidden"
          variant="ghost"
          size="sm"
          onClick={() => setOpened(false)}
        >
          <ArrowLeft /> Voltar à equipe
        </Button>
        <Portfolio
          key={active.userId}
          {...props}
          clients={clients}
          person={active}
        />
      </div>
    </div>
  );
}
