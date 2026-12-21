"use client";

import { useCallback, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ScopeWizard from "@/components/scope/ScopeWizard";
import { EscopoForm } from "@/domain/scope/types";
import { PageLoading } from "@/components/scope/PageLoading";
import { Card } from "@/components/ui/form-layout";
import { useScope, useScopeMetadata } from "@/lib/api/hooks/use-scope-api";
import { scopeApi } from "@/lib/api/services/scopes";
import { canEditScope, canManageScopes } from "@/lib/auth/scope-access";
import { useAuthSession } from "@/lib/auth/session-storage";
import { Badge } from "@/components/ui/badge";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";

export default function ScopeDetailPage() {
  const session = useAuthSession();
  const { scopeId } = useParams<{ scopeId: string }>();

  const {
    data: scopeResponse,
    isLoading: loadingScope,
    mutate,
  } = useScope(scopeId);
  const { data: metadataResponse, isLoading: loadingMetadata } =
    useScopeMetadata();

  const loading = (loadingScope && !scopeResponse) || loadingMetadata;

  const draft = scopeResponse?.draft ? scopeResponse.draft : null;

  const statusCode = scopeResponse?.status ?? "draft";

  const responsaveis = metadataResponse?.responsaveis ?? [];

  const handleSave = useCallback(
    async (nextData: EscopoForm) => {
      await scopeApi.saveScope({ id: scopeId, draft: nextData });
      await mutate();
    },
    [scopeId, mutate],
  );

  const handlePublish = useCallback(async () => {
    await scopeApi.publishScope(scopeId);
    await mutate();
  }, [scopeId, mutate]);

  if (loading) return <PageLoading label="Carregando escopo…" />;
  if (!draft || scopeResponse?.id !== scopeId)
    return (
      <div role="alert" className="p-6">
        Escopo não encontrado.{" "}
        <Link className="text-action underline" href="/scope/list">
          Voltar à lista
        </Link>
      </div>
    );

  if (statusCode === "archived")
    return (
      <div className="p-6">
        <Card>
          <Badge variant="secondary">Inativo</Badge>
          <p>
            Este escopo está inativo e disponível somente para consulta.
            Reative-o na lista de escopos para editar.
          </p>
          <Link className="underline" href={`/scope/view/${scopeId}`}>
            Consultar escopo
          </Link>
          <Link className="underline" href="/scope/list">
            Voltar à lista de escopos
          </Link>
        </Card>
      </div>
    );

  if (!canEditScope(statusCode, scopeResponse.can_edit, canManageScopes(session?.user.role)))
    return (
      <div role="alert" className="p-6">
        Você tem acesso apenas à consulta deste escopo.{" "}
        <Link className="text-action underline" href={`/scope/view/${scopeId}`}>
          Visualizar escopo
        </Link>
      </div>
    );

  return (
    <ScopeEditor
      key={scopeId}
      draft={draft}
      statusCode={statusCode}
      responsaveis={responsaveis}
      onSave={handleSave}
      onPublish={handlePublish}
    />
  );
}

function ScopeEditor({
  draft,
  statusCode,
  responsaveis,
  onSave,
  onPublish,
}: {
  draft: EscopoForm;
  statusCode: "draft" | "published";
  responsaveis: ScopeResponsible[];
  onSave: (next: EscopoForm) => Promise<void>;
  onPublish: () => Promise<void>;
}) {
  const [form, setForm] = useState(draft);

  return (
    <ScopeWizard
      form={form}
      setForm={setForm}
      responsaveis={responsaveis}
      onSave={onSave}
      onPublish={onPublish}
      status={statusCode}
    />
  );
}
