# CICADA Smart Observability & AIOps — Frontend

React single-page dashboard for the CICADA 2026 Smart Observability & AIOps Platform. It presents infrastructure/network telemetry, security event summaries, collector status, AIOps incidents and recommendations, and an auditable Egress Proof Panel. The app currently runs on local contract-shaped mock fixtures; live backend integration is not implemented.

## Stack

- React 19, TypeScript 5.9, Vite 8
- Tailwind CSS 4 (via `@tailwindcss/vite`)
- React Router 7, Recharts 3, Lucide React

## Dashboards

All routes render inside the shared `AppShell` (sidebar + header):

| Route | Page |
|---|---|
| `/` | Overview |
| `/infrastructure` | Infrastructure |
| `/network` | Network |
| `/security` | Security |
| `/collectors` | Collector Fleet |
| `/incidents` | Incidents |
| `/recommendations` | Recommendations |
| `/egress` | Egress Proof Panel |

Any other path renders the 404 page.

## Data layer and mock mode

- `src/api/client.ts` is the single data-source boundary. It exposes typed getters for all seven resources (infrastructure, network, security, collectors, incidents, recommendations, egress audit).
- `VITE_USE_MOCK=true` (the default when unset) uses the eight JSON fixtures in `public/mock/`. Fixtures are fetched via Vite's `BASE_URL`, and the `{ status: "ok", data: [...] }` envelope is validated before use.
- `VITE_USE_MOCK=false` selects an explicit live stub that throws on every call; no HTTP requests are made yet.
- Environment values are read only through `src/api/config.ts`: `VITE_USE_MOCK`, `VITE_API_BASE_URL`, and `VITE_WS_URL`. Copy `.env.example` to `.env` for local overrides.
- `src/hooks/` provides typed resource hooks with `data`, `loading`, `error` and `refetch`. Pages show loading, error-with-retry, and empty states, and never import fixture JSON directly.

## Commands

```bash
cd frontend-dashboard
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript check only
npm run build      # typecheck + production build
npm run preview    # serve the production build (http://localhost:5173)
```

`npm run build` currently emits Vite's >500 kB chunk warning because Recharts is bundled; the build still succeeds.

## Current limitations

- **Live REST/auth:** no REST adapter and no dashboard login/session-token flow. Switching to live mode will surface load errors rather than fetch data.
- **WebSocket:** no streaming client, reconnect logic, or polling fallback is implemented.
- **Contract confirmation required:** the backend auth/token flow, WebSocket endpoint and per-type payload shapes, health-state response shape, and egress detail response shape still need confirmation before live integration.
- **Egress evidence:** the contract contains field names only, so the panel shows field-name-level sent/redacted evidence; there are no raw payload values to compare.
