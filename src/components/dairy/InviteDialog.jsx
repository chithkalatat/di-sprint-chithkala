import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { selectClass } from "@/components/dairy/fields";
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
import { inviteAccount } from "@/lib/logins.functions";
const NEW = "new";
/** Render with a `key` so the form resets each time it opens. */
export function InviteDialog({ households, presetHouseholdId, onClose }) {
  const queryClient = useQueryClient();
  const invite = useServerFn(inviteAccount);
  const unlinked = households.filter((h) => !h.user_id);
  const preset = unlinked.find((h) => h.id === presetHouseholdId);
  const [role, setRole] = useState("household");
  const [householdId, setHouseholdId] = useState(preset?.id ?? NEW);
  const [name, setName] = useState(preset?.name ?? "");
  const [email, setEmail] = useState("");
  const [litres, setLitres] = useState("1");
  const send = useMutation({
    mutationFn: async () => {
      const base = {
        role,
        name: name.trim(),
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      };
      let result;
      if (role !== "household") {
        result = await invite({ data: base });
      } else if (householdId !== NEW) {
        result = await invite({ data: { ...base, householdId } });
      } else {
        const daily = Number(litres);
        if (!Number.isFinite(daily) || daily <= 0 || daily > 50) {
          throw new Error("Daily quantity must be between 0.25 and 50 litres.");
        }
        result = await invite({ data: { ...base, dailyLitres: daily } });
      }
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["accounts"] }),
        queryClient.invalidateQueries({ queryKey: ["households"] }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
      ]);
      toast.success(`Invitation sent to ${email.trim()}`);
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite an account</DialogTitle>
          <DialogDescription>
            They get an email with a link to set their own password.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="inv-role">Role</Label>
            <select
              id="inv-role"
              className={selectClass}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="household">Household</option>
              <option value="staff">Delivery staff</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          {role === "household" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="inv-household">Household</Label>
              <select
                id="inv-household"
                className={selectClass}
                value={householdId}
                onChange={(e) => {
                  setHouseholdId(e.target.value);
                  const picked = unlinked.find((h) => h.id === e.target.value);
                  if (picked) setName(picked.name);
                }}
              >
                <option value={NEW}>New household</option>
                {unlinked.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.daily_litres} L daily)
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="grid gap-1.5">
            <Label htmlFor="inv-name">Name</Label>
            <Input
              id="inv-name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="inv-email">Email</Label>
            <Input
              id="inv-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11"
            />
          </div>
          {role === "household" && householdId === NEW ? (
            <div className="grid gap-1.5">
              <Label htmlFor="inv-litres">Litres per day</Label>
              <Input
                id="inv-litres"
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
          ) : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={send.isPending}>
              <Send />
              {send.isPending ? "Sending…" : "Send invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
