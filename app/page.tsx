import { cookies } from "next/headers";
import { homeCookieName, resolveHome } from "@/lib/auth/home-page";
import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/auth/server-session";

export default async function HomePage() {
  const session = await getServerAuthSession();

  if (session?.user) {
    const preference = (await cookies()).get(
      homeCookieName(session.user),
    )?.value;
    redirect(resolveHome(session.user.role, preference).path);
  }

  redirect("/login");
}
