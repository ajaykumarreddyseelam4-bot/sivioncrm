# Sivion CRM Admin Frontend

Next.js App Router frontend for Sivion's internal CRM admin workspace.

## Run locally

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to reach the Admin sign-in.
Each role has its own sign-in and portal routes:

- `/admin/login` — Admin sign-in; `/admin` — dashboard metrics, lead status/source summaries, recent activity, and follow-ups
- `/bde/login` — BDE sign-in; `/bde` — BDE workspace
- `/ceo/login` — CEO/MD sign-in; `/ceo` — executive dashboard
- `/admin/users` — user search, role/account controls, BDE approvals, and password-reset UI
- `/admin/leads` — lead search/filters, create/edit, duplicate warning, assignment, soft-delete, details, and CSV export
- `/admin/configuration` — service, source, status, and priority lists
- `/admin/recycle-bin` — deleted leads/clients, search/filter, and confirmed restore

`/admin/team` redirects to `/admin/users` for compatibility.

## API and demo-data boundary

The sign-in screens are frontend demonstrations only: credentials are not
validated, stored, or sent, and submitting a form opens that role's demo
workspace. The admin screens use shared in-memory demo state so changes remain
visible while navigating between routes; refreshing the page resets the demo data.
The API contract types are isolated in `app/admin/admin-api.ts`. Backend routes, real authentication, server-side authorization, persistent storage, audit logging,
and password-reset delivery have not been specified or connected. The
password-reset form validates the entry but never stores or sends the password.
Do not treat UI role controls as access control.

The Clients, Opportunities, Follow-ups, Quotations, and Reports navigation
entries are marked as future scope and are not represented as working features.
The recycle-bin fixtures include example client records, but a full client
management screen is not part of this admin UI delivery. Sample records are
fictional and intended only for frontend demonstration.
