# CallOps Dashboard

The web dashboard for CallOps, a platform that records completed phone calls, tracks usage and sends signed webhooks to customer systems. Customers use it to see their calls, usage and webhook deliveries. Platform admins use it to create and manage customer workspaces.

This repository is only the user interface. The call processing is in the [backend repository](https://github.com/Afsalkp7/rana-callops-ai-be); start there for the architecture and design decisions.

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, TanStack Query, Recharts

## Run it locally

Requires Node.js 24 and the [backend](https://github.com/Afsalkp7/rana-callops-ai-be#run-it-locally) running on port 4000.

```bash
git clone https://github.com/Afsalkp7/rana-callops-ai.git frontend
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000> and sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` set in the backend's `.env`.

The defaults in `.env.local` work locally:

| Variable | Purpose |
|---|---|
| `BACKEND_API_URL` | Backend address, including `/api/v1`. Used only on the server |
| `NEXT_PUBLIC_APP_URL` | Address of this dashboard, used to block cross-site requests |

### Run the checks

```bash
npm test
npm run typecheck
npm run lint
```

## Try it

1. Sign in as the admin and create a workspace with an owner. Save the keys; they are shown only once.
2. Send a call to the backend with the provider key, using the [backend example](https://github.com/Afsalkp7/rana-callops-ai-be#see-it-in-action).
3. Sign out, then sign in as the workspace owner to see the call, the usage and the webhook delivery.

## What you can do

| Area | Features | Who |
|---|---|---|
| Dashboard | Usage totals, daily charts, recent calls and deliveries, dead-letter alert | Members, admin |
| Calls | Search, filter and view call details | Members, admin |
| Usage | Totals and daily history for a date range (UTC) | Members, admin |
| Deliveries | Follow webhook status and see failed deliveries | Members, admin |
| Replay and webhook settings | Resend a failed delivery, change the webhook URL and retries | Workspace owner, admin |
| Integration guide | Sample requests and signature verification code | Members, admin |
| Admin | Create and list workspaces, check system health | Admin |

## How it works

```mermaid
flowchart LR
    B[Browser] -->|HttpOnly cookie| N[Next.js server]
    N -->|JWT| A[CallOps API]
```

The browser never calls the backend directly. The Next.js server sits in between:

- **The login token stays out of reach of page scripts.** It is kept in an HttpOnly cookie and never returned to the browser's JavaScript.
- **Only listed API routes are forwarded.** Anything else gets a 404 before it reaches the backend.
- **Requests that change data must come from this site.** Others are rejected.
- **The backend makes the final decision on access.** Hiding a button here is only for convenience.

Pages with deliveries still in progress refresh automatically.

```text
src/
  app/          Pages and server routes (app/api)
  features/     Calls, usage, deliveries, workspaces, admin
  components/   Shared UI and charts
  lib/          API client, session and helpers
```

## What is not finished

- Automated tests are limited: 10 tests cover search input, unsaved-change warnings and refresh errors. There are no browser end-to-end tests yet.
- Signing out clears the cookie, but the backend cannot revoke a token before it expires.
