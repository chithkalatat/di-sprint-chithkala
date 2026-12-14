<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Reads go through the browser Supabase client under RLS, with query options in `src/lib/queries.js`. Why: Realtime invalidation and RLS already scope each role's data.
- Deliveries and pauses are written only through the SQL functions `mark_delivered`, `undo_delivery`, `create_pause` and `end_pause`; the tables grant SELECT only. Why: the billing rules (no charge for paused days, one delivery per day) are enforced in one place.
- Nothing is hard-deleted from `deliveries` or `pauses` (status `undone`, `cancelled_at`). Why: Realtime DELETE events ignore RLS, so the app listens to INSERT and UPDATE only.
- Bills are computed from `deliveries` rows with status `delivered` (`monthly_billing` in SQL, `computeBill` in `src/lib/dairy.js`); the price comes from `app_settings`, never a constant in code.
- All dates are IST date strings (`YYYY-MM-DD`) from `istToday()` in `src/lib/dairy.js`; never use the browser's local date.
- Roles live in `user_roles` (owner, staff, household); accounts are invited by email by the owner through `src/lib/logins.functions.js` (service-role work after a `has_role` owner check); there is no public sign-up.
- Pages behind sign-in live under `src/routes/_authenticated/`, whose gate puts `user` and `roles` into the route context.
