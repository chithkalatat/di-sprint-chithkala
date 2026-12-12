import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

/** Refreshes every dashboard when a household, delivery or pause changes anywhere. */
export function useLiveUpdates() {
  const queryClient = useQueryClient();

  useEffect(() => {
    let channel = supabase.channel(`dairy-${Math.random().toString(36).slice(2)}`);
    for (const table of ["households", "deliveries", "pauses"]) {
      const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: [table] });
        void queryClient.invalidateQueries({ queryKey: ["billing"] });
      };
      channel = channel
        .on("postgres_changes", { event: "INSERT", schema: "public", table }, refresh)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table }, refresh);
    }
    channel.subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
