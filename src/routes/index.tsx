import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Home, IndianRupee, Truck } from "lucide-react";

import { Logo } from "@/components/dairy/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gokula Fresh Dairy – Milk Delivery Management" },
      {
        name: "description",
        content:
          "Fresh milk every morning in Vijayanagar, Mysuru. Track deliveries, pause when you are away and see your bill.",
      },
      { property: "og:title", content: "Gokula Fresh Dairy – Milk Delivery Management" },
      {
        property: "og:description",
        content:
          "Fresh milk every morning in Vijayanagar, Mysuru. Track deliveries, pause when you are away and see your bill.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: Home,
    title: "For households",
    text: "See today's delivery, pause when you travel and check your bill any day of the month.",
  },
  {
    icon: Truck,
    title: "For delivery staff",
    text: "One list for the morning round. Tap once when the milk is delivered.",
  },
  {
    icon: IndianRupee,
    title: "For the owner",
    text: "Monthly bills worked out from real deliveries, ready to export.",
  },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Logo className="size-10 shrink-0" />
          <span className="truncate font-bold">Gokula Fresh Dairy</span>
        </div>
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/dashboard">Sign in</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        <section className="rounded-3xl bg-linear-to-br from-primary to-delivered-strong px-6 py-12 text-primary-foreground sm:px-12 sm:py-16">
          <p className="flex items-center gap-2 text-sm font-semibold opacity-90">
            <CalendarCheck className="size-4" aria-hidden="true" />
            Vijayanagar, Mysuru · every morning
          </p>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Fresh milk at your door, and every litre on record.
          </h1>
          <p className="mt-4 max-w-xl text-base opacity-90 sm:text-lg">
            Gokula Fresh Dairy's delivery book — deliveries, pauses and monthly bills in one place.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" variant="secondary" className="h-12 px-8 text-base">
              <a href="/demo.html">Try the demo</a>
            </Button>
            <Link className="font-semibold underline underline-offset-4" to="/dashboard">
              Open my dashboard
            </Link>
          </div>
          <p className="mt-3 text-sm">Explore eight sample households. Demo changes stay in this browser.</p>

        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-card p-5 shadow-(--shadow-card)">
              <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
