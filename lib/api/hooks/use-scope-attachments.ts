"use client";

import useSWR from "swr";
import { scopeAttachmentApi } from "@/lib/api/services/scope-attachments";

export function useScopeAttachments(scopeId: string | null) {
  return useSWR(scopeId ? `scope-attachments:${scopeId}` : null, () => {
    if (!scopeId) throw new Error("Escopo inválido.");
    return scopeAttachmentApi.list(scopeId);
  });
}

export type ScopeAttachmentResource = ReturnType<typeof useScopeAttachments>;
