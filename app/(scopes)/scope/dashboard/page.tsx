import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/auth/server-session";
import {
  available,
  panelCookie,
  visiblePanels,
} from "@/components/dashboard/preferences";
import DashboardRoleView from "./role-view";

export default async function ScopeDashboardPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  const { id, role } = session.user;
  if (!Object.hasOwn(available, role)) redirect("/scope/list");

  const cookieName = panelCookie(id, role);
  const saved = (await cookies()).get(cookieName)?.value;

  return (
    <DashboardRoleView
      key={cookieName}
      role={role}
      cookieName={cookieName}
      initialPanels={visiblePanels(role, saved)}
    />
  );
}
