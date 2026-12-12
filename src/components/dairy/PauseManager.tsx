import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarOff, PlayCircle, X } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { addDays, formatDate } from "@/lib/dairy";

type Pause = { id: string; start_date: string; end_date: string };

export function PauseManager({
  householdId,
  pauses,
  today,
}: {
  householdId: string;
  pauses: readonly Pause[];
  today: string;
}) {
  const queryClient = useQueryClient();
  const id = useId();
  const tomorrow = addDays(today, 1);
  const [start, setStart] = useState(tomorrow);
  const [end, setEnd] = useState(tomorrow);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["pauses"] }),
      queryClient.invalidateQueries({ queryKey: ["billing"] }),
    ]);

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("create_pause", {
        _household_id: householdId,
        _start: start,
        _end: end,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await refresh();
      toast.success(`Deliveries paused from ${formatDate(start)} to ${formatDate(end)}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const endPause = useMutation({
    mutationFn: async (pause: Pause) => {
      const { error } = await supabase.rpc("end_pause", { _pause_id: pause.id });
      if (error) throw new Error(error.message);
    },
    onSuccess: async (_data, pause) => {
      await refresh();
      toast.success(pause.start_date <= today ? "Deliveries resumed" : "Pause cancelled");
    },
    onError: (e) => toast.error(e.message),
  });

  const current = pauses.filter((p) => p.end_date >= today);

  return (
    <div>
      <form
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-start`}>Pause from</Label>
          <Input
            id={`${id}-start`}
            type="date"
            required
            min={today}
            value={start}
            className="h-11"
            onChange={(e) => {
              setStart(e.target.value);
              if (e.target.value > end) setEnd(e.target.value);
            }}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-end`}>Until (last paused day)</Label>
          <Input
            id={`${id}-end`}
            type="date"
            required
            min={start || today}
            value={end}
            className="h-11"
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-11" disabled={create.isPending}>
          <CalendarOff />
          {create.isPending ? "Pausing…" : "Pause deliveries"}
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        Paused days are never charged. Deliveries start again by themselves the day after the pause
        ends.
      </p>

      <ul className="mt-4 grid gap-2" data-testid="pause-list">
        {current.length === 0 ? (
          <li className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
            No pauses planned.
          </li>
        ) : (
          current.map((pause) => {
            const active = pause.start_date <= today;
            return (
              <li
                key={pause.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-paused-soft px-4 py-3 text-paused-strong"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {formatDate(pause.start_date)} – {formatDate(pause.end_date)}
                  </p>
                  <p className="text-xs">{active ? "Paused now" : "Upcoming pause"}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 bg-card text-foreground"
                  disabled={endPause.isPending}
                  onClick={() => endPause.mutate(pause)}
                >
                  {active ? <PlayCircle /> : <X />}
                  {active ? "Resume now" : "Cancel pause"}
                </Button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
