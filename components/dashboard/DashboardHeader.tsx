import { ChevronRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { GlobalSearch } from "./GlobalSearch";
import NotificationsPanel from "../user/NotificationsPanel";
import { ThemeToggle } from "@/components/theme-toggle";

export default function DashboardHeader({
  headerText,
}: {
  headerText: string;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 min-w-0 shrink-0 items-center justify-between gap-2 border-b bg-card px-3 text-card-foreground sm:px-5 lg:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-2 text-sm sm:gap-3">
        <SidebarTrigger
          aria-label="Alternar menu lateral"
          className="-ml-1 size-8 shrink-0 text-muted-foreground"
        />
        <Separator
          orientation="vertical"
          className="hidden data-[orientation=vertical]:h-5 sm:block"
        />
        <span className="hidden shrink-0 text-muted-foreground lg:inline">
          Grupo Casco
        </span>
        <ChevronRight
          aria-hidden
          className="hidden size-4 shrink-0 text-muted-foreground/70 lg:block"
        />
        <span className="truncate font-semibold" title={headerText}>
          {headerText}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
        <GlobalSearch />
        <Separator
          orientation="vertical"
          className="mx-1 hidden data-[orientation=vertical]:h-5 sm:block"
        />
        <ThemeToggle />
        <NotificationsPanel />
      </div>
    </header>
  );
}
