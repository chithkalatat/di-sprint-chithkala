import { createFileRoute, redirect } from "@tanstack/react-router";

// Sends each person to the dashboard for their role.
export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: ({ context }) => {
    if (context.roles.includes("owner")) throw redirect({ to: "/owner" });
    if (context.roles.includes("staff")) throw redirect({ to: "/staff" });
    if (context.roles.includes("household")) throw redirect({ to: "/household" });
  },
  head: () => ({
    meta: [
      { title: "Dashboard – Gokula Fresh Dairy" },
      { name: "description", content: "Your Gokula Fresh Dairy dashboard." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Dashboard – Gokula Fresh Dairy" },
      { property: "og:description", content: "Your Gokula Fresh Dairy dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NoAccess,
});

function NoAccess() {
  return (
    <div className="mx-auto max-w-md rounded-3xl border bg-card p-8 text-center shadow-(--shadow-card)">
      <h1 className="text-xl font-bold">Your account isn't set up yet</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Please ask Gokula Fresh Dairy to link this account to your household or delivery round.
      </p>
    </div>
  );
}
