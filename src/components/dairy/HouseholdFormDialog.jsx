import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
/** Add a household subscription, or edit one. Render with a `key` so the form resets per household. */
export function HouseholdFormDialog({ household, nextOrder, onClose }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(household?.name ?? "");
  const [address, setAddress] = useState(household?.address ?? "");
  const [litres, setLitres] = useState(String(household?.daily_litres ?? 1));
  const [order, setOrder] = useState(String(household?.route_order ?? nextOrder));
  const [active, setActive] = useState(household?.active ?? true);
  const save = useMutation({
    mutationFn: async () => {
      const daily = Number(litres);
      const routeOrder = Number(order);
      if (!name.trim()) throw new Error("Enter the household name.");
      if (!Number.isFinite(daily) || daily <= 0 || daily > 50) {
        throw new Error("Daily quantity must be between 0.25 and 50 litres.");
      }
      if (!Number.isInteger(routeOrder) || routeOrder < 0) {
        throw new Error("Route position must be a whole number.");
      }
      const values = {
        name: name.trim(),
        address: address.trim(),
        daily_litres: daily,
        route_order: routeOrder,
        active,
      };
      const { error } = household
        ? await supabase.from("households").update(values).eq("id", household.id)
        : await supabase.from("households").insert(values);
      if (error) throw new Error("The household could not be saved. Please try again.");
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["households"] }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
      ]);
      toast.success(household ? "Subscription updated" : "Household added");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{household ? `Edit ${household.name}` : "Add household"}</DialogTitle>
          <DialogDescription>
            {household
              ? "A new daily quantity applies from the next delivery. Past bills do not change."
              : "Adds a subscription to the delivery route."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="hh-name">Household name</Label>
            <Input
              id="hh-name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="hh-address">Address</Label>
            <Input
              id="hh-address"
              maxLength={200}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="hh-litres">Litres per day</Label>
              <Input
                id="hh-litres"
                type="number"
                inputMode="decimal"
                required
                min={0.25}
                max={50}
                step={0.25}
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="hh-order">Position on route</Label>
              <Input
                id="hh-order"
                type="number"
                inputMode="numeric"
                required
                min={0}
                step={1}
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="h-11"
              />
            </div>
          </div>
          {household ? (
            <div className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3">
              <div>
                <Label htmlFor="hh-active">Subscription active</Label>
                <p className="text-xs text-muted-foreground">
                  Switch off to stop deliveries for good. Past bills are kept.
                </p>
              </div>
              <Switch id="hh-active" checked={active} onCheckedChange={setActive} />
            </div>
          ) : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : household ? "Save changes" : "Add household"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
