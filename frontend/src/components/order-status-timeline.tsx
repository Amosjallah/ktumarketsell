const ORDER_STEPS = [
  { key: "pending_payment", label: "Awaiting payment" },
  { key: "paid", label: "Paid" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

const TERMINAL = new Set(["cancelled", "refunded"]);

function orderStepIndex(status: string): number {
  if (TERMINAL.has(status)) return -1;
  const i = ORDER_STEPS.findIndex((s) => s.key === status);
  return i >= 0 ? i : 0;
}

export function OrderStatusTimeline({ status }: { status: string }) {
  const s = status.replace(/_/g, " ");
  if (TERMINAL.has(status)) {
    return (
      <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900/60">
        <p className="text-sm font-medium capitalize text-zinc-800 dark:text-zinc-200">Order status: {s}</p>
        <p className="mt-1 text-xs text-zinc-500">This order is closed — no delivery milestones apply.</p>
      </div>
    );
  }

  const active = orderStepIndex(status);

  return (
    <div className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Progress</p>
      <ol className="mt-3 flex flex-wrap gap-2 sm:flex-nowrap sm:gap-0">
        {ORDER_STEPS.map((step, idx) => {
          const past = idx < active;
          const current = idx === active && status !== "delivered";
          const complete = past || status === "delivered";
          return (
            <li key={step.key} className="flex min-w-0 flex-1 items-center">
              <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                <span
                  className={
                    complete
                      ? "flex h-8 w-8 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white dark:bg-amber-500 dark:text-zinc-950"
                      : current
                        ? "flex h-8 w-8 items-center justify-center rounded-full border-2 border-amber-500 bg-amber-50 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                        : "flex h-8 w-8 items-center justify-center rounded-full border border-zinc-300 bg-white text-xs font-medium text-zinc-400 dark:border-zinc-600 dark:bg-zinc-900"
                  }
                >
                  {complete ? "✓" : idx + 1}
                </span>
                <span
                  className={
                    current || (status === "delivered" && idx === active)
                      ? "mt-1.5 line-clamp-2 text-[10px] font-semibold text-amber-800 dark:text-amber-300 sm:text-xs"
                      : "mt-1.5 line-clamp-2 text-[10px] text-zinc-500 dark:text-zinc-400 sm:text-xs"
                  }
                >
                  {step.label}
                </span>
              </div>
              {idx < ORDER_STEPS.length - 1 && (
                <div
                  className={
                    idx < active || status === "delivered"
                      ? "mx-0.5 hidden h-0.5 w-4 shrink-0 bg-amber-500 sm:block sm:w-6"
                      : "mx-0.5 hidden h-0.5 w-4 shrink-0 bg-zinc-200 dark:bg-zinc-700 sm:block sm:w-6"
                  }
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
