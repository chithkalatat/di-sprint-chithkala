# Gokula Fresh Dairy

[Open the app](https://gokula-milk-route.lovable.app/) · [Try all three roles without signing in](https://gokula-milk-route.lovable.app/demo.html) · [Read the three-slide pitch](./pitch.pdf)

## Why a missed pause matters

Gokula Fresh Dairy is a fictional family dairy in Vijayanagar, Mysuru. Staff tick off 180 morning deliveries in a notebook. A travel request sent by phone or WhatsApp can miss the route book. The owner spends two days each month calculating bills and handles about 12 disputes. For a family buying one litre a day, five wrongly charged mornings add ₹280.

## Try one delivery in 90 seconds

Use the [practice demo](https://gokula-milk-route.lovable.app/demo.html) in a single browser. It stores fictional data locally. **Reset demo** restores the original eight homes and removes practice changes. The separate signed-in app uses Supabase to share records across devices.

1. **Household** — Choose Rao and note the running bill. Select **Pause deliveries**, keep both dates on today and confirm. Both dates count.
2. **Delivery** — Find Rao, 0.5 L. The route shows **Paused** and **Skip**. Staff cannot confirm this stop.
3. **Household** — Select **Resume today**. No charge appears until milk is delivered.
4. **Delivery** — Tap **Done** beside Rao. The half-litre delivery adds 0.5 × ₹56 = **₹28**.
5. **Owner** — Find Rao, open **View bill** and check today's line. Refresh to see the change persist. Select **Export CSV** to download all eight bills for the selected month.
6. **Delivery** — Tap **Undo** beside Rao. Return to **Owner** to check that the bill falls by ₹28.

For a second check, open Patel's bill and look at the 5th through the 9th. Each paused date shows ₹0. Reddy has a separate pause from the 20th through the 22nd. Use the current sample month for these examples.

## What changes for the dairy

The family enters dates directly. Staff see which stops to skip on their phone. The owner can trace each rupee back to a delivery and review exceptions instead of adding up paper ticks.

| Monthly measure | Brief baseline | Pilot target | Working |
|---|---:|---:|---|
| Billing work | 2 days | 4 hours | Assume 8 hours/day. Today takes 16 hours. Reviewing 180 bills at 1 minute each takes 3 hours. Allow 1 hour for corrections. Saving = 16 − 4 = **12 hours (75%)**. |
| Disputes | About 12 | About 6 | If clearer delivery records prevent half, 12 × 50% = **6 fewer disputes**. |

These are projections. No live pilot has measured savings yet. Time the first full billing cycle and count disputed bills for the same 180 homes, including the reason for each dispute. If review takes two minutes per home, billing takes 6 + 1 = 7 hours and saves 9 hours.

## Check the arithmetic

A worked **30-day example** assumes every scheduled delivery is confirmed except the listed pauses. The app shows actual confirmations in its selected calendar month, so a running bill will differ.

| Household | L/day | Pause dates | Confirmed days | Litres | Bill at ₹56/L |
|---|---:|---|---:|---:|---:|
| Sharma | 1 | — | 30 | 30 | ₹1,680 |
| Rao | 0.5 | — | 30 | 15 | ₹840 |
| Iyer | 2 | — | 30 | 60 | ₹3,360 |
| Patel | 1 | 5–9 | 25 | 25 | ₹1,400 |
| Gowda | 1.5 | — | 30 | 45 | ₹2,520 |
| Thomas | 0.5 | — | 30 | 15 | ₹840 |
| Bhat | 1 | — | 30 | 30 | ₹1,680 |
| Reddy | 2 | 20–22 | 27 | 54 | ₹3,024 |
| **Total** | **9.5** | **8 paused stops** | **232** | **274** | **₹15,344** |

9.5 L × 30 = 285 L scheduled. Patel skips 5 L and Reddy skips 6 L. That leaves 274 L × ₹56 = ₹15,344. Charging for every date would add **₹616 in incorrect charges**. This amount represents milk the families did not receive.

## How the app works

- **Signed-in app** — React, JavaScript, TanStack Start and Tailwind CSS. Supabase Auth links users to roles. Postgres stores households, pauses, deliveries and rates. Realtime refreshes the dashboards when records change.
- **Billing** — The database sums confirmed litres at the price recorded on each delivery. A pending or paused stop adds nothing. The calendar uses India time. Each household has at most one delivery record per day.
- **Code map** — Role screens live under `src/routes/_authenticated/`. See `src/lib/dairy.js` for billing and date helpers, `supabase/migrations/` for database rules and `public/demo.html` for the separate practice implementation.
- **Scope** — Eight fictional households illustrate the workflow. The public demo does not share state across devices. A production rollout would need verified account access, invitation settings and a real route pilot.

## JavaScript project layout

Edit the signed-in React screens in `src/routes/_authenticated/owner.jsx`, `staff.jsx` and `household.jsx`. Shared utilities use .js and components use .jsx. The public demo remains in `public/demo.html`. Run `npm run dev` and use the printed local address with /demo.html or /auth. A local authenticated session uses the configured Supabase database.

TanStack Start generates its own route declarations under the ignored .tanstack folder during dev, build and test. The small tsconfig.json lets Lovable read path aliases from jsconfig.json. No TypeScript application source needs editing.

## Run and test

Open `public/demo.html` in a browser for the standalone demo. For the full app, install Node 24 and run these commands from the repository root.

```sh
npm install --legacy-peer-deps
npm test
node demo-check.mjs
npm run build
npm run dev
```

For a fresh database, use your own Supabase project and apply the SQL files in chronological order once. Set the Supabase URL and publishable key for the client and server using the names in `src/integrations/supabase/`. Configure the admin key only in the server environment. Create the first owner in Auth and link its UUID in `user_roles`. Link a test household to an existing row through `households.user_id`. Allow the deployed site's exact `/reset-password` URL for recovery. Keep credentials out of the repository.

Vitest covers billing, date logic and routing. The separate demo check exercises pause, resume, blocked stops, undo, duplicate taps, conflicting dates, a cross-month pause and the eight bills above. To test live synchronization, use separate signed-in sessions for the household, staff and owner and repeat the Rao workflow.

## AI tools used

I used **Lovable** to generate the initial application, dashboards and Supabase integration. I used **ChatGPT and Codex** to refine the workflow, build the standalone demo, check billing cases and prepare the documentation and pitch. GitHub stores the code and Lovable hosts the app.
