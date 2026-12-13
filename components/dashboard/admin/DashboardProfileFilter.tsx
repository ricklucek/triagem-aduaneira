"use client";

import { UsersRound } from "lucide-react";
import { useUserTags } from "@/lib/api/hooks/use-dashboards";
import { Button } from "@/components/ui/button";

export default function DashboardProfileFilter({
  tagId,
  onTagChange,
}: {
  tagId?: string;
  onTagChange: (tagId?: string) => void;
}) {
  const { data: tags = [], isLoading, error, mutate } = useUserTags();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <UsersRound className="size-5 text-action" /> Equipe
      </h2>
      {error ? (
        <Button variant="outline" size="sm" onClick={() => void mutate()}>
          Recarregar perfis
        </Button>
      ) : (
        <select
          aria-label="Perfil da equipe"
          value={tagId ?? ""}
          onChange={(event) => onTagChange(event.target.value || undefined)}
          disabled={isLoading}
          className="h-9 max-w-full min-w-0 rounded-lg border bg-card px-3 text-sm @sm:min-w-52"
        >
          <option value="">Todos os perfis</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name} ({tag.users_count ?? 0})
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
