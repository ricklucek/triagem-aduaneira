"use client";

import { useSearchParams } from "next/navigation";
import { PrepostosManager } from "@/components/settings/prepostos-manager";

export default function SettingsPrepostosPage() {
  const action = useSearchParams().get("action");
  return <PrepostosManager action={action ?? undefined} />;
}
