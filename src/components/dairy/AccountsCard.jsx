import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listAccounts, removeAccount } from "@/lib/logins.functions";
const ROLE_LABEL = { owner: "Owner", staff: "Delivery staff", household: "Household" };
export function AccountsCard({ onInvite }) {
  const queryClient = useQueryClient();
  const list = useServerFn(listAccounts);
  const remove = useServerFn(removeAccount);
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => list() });
  const removal = useMutation({
    mutationFn: async (account) => {
      const result = await remove({ data: { userId: account.id } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async (_d, account) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["accounts"] }),
        queryClient.invalidateQueries({ queryKey: ["households"] }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
      ]);
      toast.success(`${account.email} can no longer sign in`);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section
      className="rounded-2xl border bg-card p-4 shadow-(--shadow-card) sm:p-6"
      aria-labelledby="accounts-title"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 id="accounts-title" className="text-lg font-bold">
            Accounts
          </h2>
          <p className="text-sm text-muted-foreground">Who can sign in, and as what.</p>
        </div>
        <Button onClick={onInvite} className="shrink-0">
          <UserPlus />
          Invite account
        </Button>
      </div>
      {accounts.isPending ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading accounts…</p>
      ) : accounts.isError ? (
        <p className="mt-4 text-sm text-destructive">Accounts could not be loaded.</p>
      ) : (
        <ul className="mt-4 divide-y" data-testid="accounts-list">
          {accounts.data.map((account) => (
            <li
              key={`${account.id}-${account.role}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {account.name || account.email}
                  {account.isYou ? (
                    <span className="font-normal text-muted-foreground"> (you)</span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">
                    {ROLE_LABEL[account.role]}
                    {account.household ? ` · ${account.household}` : ""}
                  </Badge>
                  {account.status === "invited" ? (
                    <Badge className="bg-pending-soft text-pending-strong hover:bg-pending-soft">
                      Invitation sent
                    </Badge>
                  ) : null}
                </div>
              </div>
              {account.isYou ? null : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-destructive"
                  aria-label={`Remove ${account.email}`}
                  disabled={removal.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove ${account.email}? They will no longer be able to sign in. Deliveries and bills are kept.`,
                      )
                    ) {
                      removal.mutate(account);
                    }
                  }}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
