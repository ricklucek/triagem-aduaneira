import { Skeleton } from "@/components/ui/skeleton";

export function PageLoading({
  label,
  list = false,
}: {
  label: string;
  list?: boolean;
}) {
  return (
    <div role="status" className="@container w-full min-w-0 bg-muted/30">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="mx-auto grid max-w-[1800px] gap-5 p-4 @lg:p-6 @5xl:px-8"
      >
        <div
          className={
            list
              ? "flex items-center justify-between gap-6"
              : "-mx-4 -mt-4 grid gap-6 bg-card p-4 @lg:-mx-6 @lg:-mt-6 @lg:p-6 @5xl:-mx-8 @5xl:px-8"
          }
        >
          <div className="flex items-start gap-4">
            {!list && (
              <Skeleton className="hidden size-14 rounded-2xl @lg:block" />
            )}
            <div className="grid gap-3">
              <Skeleton
                className={list ? "h-8 w-32" : "h-7 w-[55cqw] max-w-md"}
              />
              {!list && (
                <>
                  <Skeleton className="h-4 w-[40cqw] max-w-60" />
                  <Skeleton className="h-4 w-36" />
                </>
              )}
            </div>
          </div>
          {list ? (
            <Skeleton className="h-10 w-1/3 max-w-60 rounded-xl" />
          ) : (
            <>
              <Skeleton className="h-4 w-2/3 max-w-lg" />
              <Skeleton className="h-10 rounded-lg @4xl:h-20" />
            </>
          )}
        </div>
        {list && (
          <div className="grid grid-cols-2 gap-4 @4xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        )}
        <div
          className={list ? "grid" : "grid gap-5 @4xl:grid-cols-[1.65fr_1fr]"}
        >
          {(list ? [0] : [0, 1]).map((i) => (
            <div key={i} className="grid gap-6 rounded-2xl bg-card p-5">
              <Skeleton className="h-6 w-1/3" />
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-9 w-full" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
