import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/dairy/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in – Gokula Fresh Dairy" },
      { name: "description", content: "Sign in to your Gokula Fresh Dairy account." },
      { property: "og:title", content: "Sign in – Gokula Fresh Dairy" },
      { property: "og:description", content: "Sign in to your Gokula Fresh Dairy account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});
function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);
  async function submit() {
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          toast.error("Wrong email or password. Please try again.");
          return;
        }
        await navigate({ to: "/dashboard", replace: true });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error("The email could not be sent. Please try again in a little while.");
          return;
        }
        setSent(true);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo className="size-16" />
          <span className="text-xl font-extrabold">Gokula Fresh Dairy</span>
        </Link>
        <div className="rounded-3xl border bg-card p-6 shadow-(--shadow-card)">
          <h1 className="text-lg font-bold">
            {mode === "signin" ? "Sign in" : "Forgot your password?"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signin"
              ? "Use the email your invitation was sent to."
              : "Enter your email and we'll send a link to set a new password."}
          </p>
          {mode === "forgot" && sent ? (
            <p
              className="mt-5 rounded-xl bg-delivered-soft px-4 py-3 text-sm text-delivered-strong"
              role="status"
            >
              If an account exists for {email.trim()}, a link is on its way. Check your inbox.
            </p>
          ) : (
            <form
              className="mt-5 grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 text-base"
                />
              </div>
              {mode === "signin" ? (
                <div className="grid gap-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>
              ) : null}
              <Button type="submit" className="h-12 text-base" disabled={busy}>
                {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Send reset link"}
              </Button>
            </form>
          )}
          <button
            type="button"
            className="mt-4 w-full text-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
            onClick={() => {
              setMode(mode === "signin" ? "forgot" : "signin");
              setSent(false);
            }}
          >
            {mode === "signin" ? "Forgot password?" : "Back to sign in"}
          </button>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Accounts are created by the dairy. Ask Gokula Fresh Dairy for an invitation.
        </p>
      </div>
    </div>
  );
}
