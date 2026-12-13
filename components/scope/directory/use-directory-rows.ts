import useSWR from "swr";
import { http } from "@/lib/api/config/http";
import { API_ROUTES } from "@/lib/api/config/routes";
import type { Area, RecordRow } from "./model";

export function useDirectoryRows(area: Area | null) {
  return useSWR(
    area && API_ROUTES.directory.list(area),
    async (url) => (await http.get<{ items: RecordRow[] }>(url)).data,
  );
}
