import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-secondary text-primary",
  delivered: "bg-delivered-soft text-delivered-strong",
  pending: "bg-pending-soft text-pending-strong",
  paused: "bg-paused-soft text-paused-strong",
} as const;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-(--shadow-card)" data-testid="stat-card">
      <div className="flex items-center gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <p className="min-w-0 text-sm font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
