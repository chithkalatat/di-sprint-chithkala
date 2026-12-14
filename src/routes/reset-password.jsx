import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/dairy/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set your password – Gokula Fresh Dairy" },
      { name: "description", content: "Choose a password for your Gokula Fresh Dairy account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set your password – Gokula Fresh Dairy" },
      {
        property: "og:description",
        content: "Choose a password for your Gokula Fresh Dairy account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});
function ResetPasswordPage() {
  const navigate = useNavigate();
  // "checking" until we know whether the email link (invitation or password reset) signed the person in.
  const [state, setState] = useState("checking");
  const [isInvite, setIsInvite] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // Read the link type before the Supabase client consumes the URL hash.
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const type = params.get("type");
    const fromLink = type === "recovery" || type === "invite";
    setIsInvite(type === "invite");
    void supabase.auth.getSession().then(({ data }) => {
      setState(fromLink && data.session ? "ready" : "invalid");
    });
  }, []);
  async function submit() {
    if (password.length < 8) {
      toast.error("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("The password could not be saved. Try a different one.");
      return;
    }
    toast.success("Password saved");
    await navigate({ to: "/dashboard", replace: true });
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo className="size-16" />
          <span className="text-xl font-extrabold">Gokula Fresh Dairy</span>
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-(--shadow-card)">
          {state === "checking" ? (
            <p className="text-sm text-muted-foreground" role="status">
              Checking your link…
            </p>
          ) : state === "invalid" ? (
            <>
              <h1 className="text-lg font-bold">This link no longer works</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Links from our emails can be used once and expire after a while. Ask for a new one
                from the sign-in page.
              </p>
              <Button asChild className="mt-5 h-12 w-full text-base">
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-lg font-bold">
                {isInvite ? "Welcome! Set your password" : "Set a new password"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Use at least 8 characters.</p>
              <form
                className="mt-5 grid gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                <div className="grid gap-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="confirm-password">Repeat password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>
                <Button type="submit" className="h-12 text-base" disabled={busy}>
                  {busy ? "Saving…" : "Save password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
