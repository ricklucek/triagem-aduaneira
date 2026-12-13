import type { ComponentProps, ReactNode } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export function PageActions({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full items-center rounded-xl border bg-card p-1 print:hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ActionDivider() {
  return <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />;
}

export function PageAction({
  primary,
  className,
  ...props
}: ComponentProps<typeof Button> & { primary?: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn(
        "rounded-lg data-[state=open]:bg-muted",
        primary ? "text-primary hover:text-primary" : "text-foreground",
        className,
      )}
      {...props}
    />
  );
}
