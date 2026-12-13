# Gokula Fresh Dairy

A milk delivery and billing app for a fictional dairy in Vijayanagar, Mysuru. The dairy serves 180 homes, spends two days a month billing and receives about 12 disputes. This prototype uses eight sample subscriptions to demonstrate a daily record that families, the route team and the owner can check.

## Try it

Choose **Try the demo** on the homepage or open public/demo.html in a browser. Practice mode stores fictional records in the current browser only. Reset demo restores the examples. It never reads or updates Supabase.

1. Choose Household and select Rao. Pause today and confirm.
2. In Delivery, check that Rao is paused and has no Done button.
3. Resume today in Household. In Delivery, tap Done on Rao's row.
4. In Owner, open Rao's bill. Half a litre adds ₹28. Undo the delivery and check that the total falls by ₹28.
5. Check Khan's pause from the 5th through the 9th and Reddy's from the 20th through the 22nd. Export the monthly CSV.

## Signed-in app

Lovable generated the React, TypeScript and TanStack Start project. Supabase supplies Auth, Postgres and Realtime. Codex added the standalone practice mode and its workflow test. The signed-in dashboards use the shared database. The practice view is a separate implementation and should be tested separately.

- Households manage pauses and review their delivery calendar and running bill.
- Staff mark or undo today's deliveries. Paused dates are inclusive and automatically expire.
- The owner manages subscriptions and invitations, reviews each monthly bill and downloads CSVs.

India time determines the delivery date. The bill sums the confirmed litres at the recorded rate for each delivery. The sample rate is ₹56/L. A 30-day month with all scheduled deliveries confirmed except the two sample pauses totals ₹15,344.

## Set up the live project

Keep the existing Lovable Supabase connection if configured. In the linked database, check for households, deliveries, pauses, user_roles and app_settings. Verify eight seeded households. The migration in supabase/migrations is intended for a fresh project. Do not rerun the seed on a populated database.

For a fresh copy, configure the Supabase connection using the variables in .env.example. Keep admin credentials exclusively in the server environment. The account invitation and listing functions require SUPABASE_SERVICE_ROLE_KEY on the server. The client uses the project URL and publishable key. Use invitation-only sign-in and allow the published origin's /reset-password URL for invites and resets.

The migration creates sample households but no owner login. In the project you administer, check existing owners first. If none exists, create your own confirmed user in Supabase Authentication. Copy its user UUID, then add a row in public.user_roles with that user_id and role owner. Leave generated fields at their defaults. Sign in and use the owner account panel to invite a staff user and a household linked to the existing Rao row. Each invitee sets their own password. Test with separate browser profiles.

## Develop and check

Use Node 24 with npm. Copy .env.example to .env locally and supply your project configuration. Run npm ci --legacy-peer-deps, npm run dev, npm test, node demo-check.mjs and npm run build. The demo check runs with jsdom. The production app requires a server runtime for account management. Use Lovable Publish for the connected project.

Before sharing, test the published URL in a private window, then confirm the signed-in workflow against the real project. Check that a household pause reaches staff, Done updates the owner's bill, and Undo reverses the amount. Keep the pitch PDF in the repository root.
