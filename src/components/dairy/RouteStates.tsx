import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PagePending() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground" role="status">
      <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      <span className="ml-2 text-sm">Loading…</span>
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-bold">We couldn't load this page</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Please check your internet connection and try again.
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-bold">Page not found</h1>
      <Button asChild className="mt-6">
        <Link to="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
