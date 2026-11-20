# DEVELOPMENT_CONTEXT.md

Checkpoint for future OpenCode sessions — **Member 4, Frontend Dashboard**.

## 1. Project purpose and role

Smart Observability & AIOps Platform (CICADA 2026): a **local-first, two-tier** system where a customer-side collector redacts/aggregates telemetry and transmits **metadata only** to a centralized SaaS platform. The SaaS provides tenant-isolated dashboards, AIOps incidents/recommendations, and an auditable Egress Proof Panel.

- Active repo: `/mnt/c/Pranav/CICADA/smart-observability-aiops`
- Branch: `feature/frontend-dashboard`
- My owned workspace: `frontend-dashboard/` only.
- Do **not** modify `collector-security/`, `backend-database/`, `aiops-engine/`, `shared/`, root `README.md`, or the separate reference docs folder.
- Frontend is a leaf consumer: build against contract-shaped mocks first, then swap only the data source at integration.
- Highest-visibility mandatory UI: **Egress Proof Panel**. Also required: four health states (`Excellent`/`Good`/`Fair`/`Poor`) with visible `reason` and stale indication.

## 2. Technology stack and installed dependencies

Node `v24.21.0`, npm `11.19.0`.

| Package | Version |
|---|---|
| react | 19.3.1 |
| react-dom | 19.3.1 |
| react-router-dom | 7.18.6 |
| recharts | 3.11.0 |
| lucide-react | 1.77.0 |
| react-is | 19.3.1 |
| vite | 8.3.8 |
| @vitejs/plugin-react | 6.3.0 |
| tailwindcss | 4.3.5 |
| @tailwindcss/vite | 4.3.5 |
| typescript | 5.9.3 |
| @types/react | 19.3.0 |
| @types/react-dom | 19.3.0 |

TypeScript is pinned to latest 5.x (`5.9.3`), not `7.0.2`, for tooling compatibility. `npm install` added 89 packages with 0 vulnerabilities.

## 3. Current folder structure and architecture

```text
frontend-dashboard/
├── .env.example, .gitignore, README.md
├── index.html, package.json, package-lock.json
├── tsconfig.json, vite.config.ts
├── public/mock/
│   ├── .gitkeep
│   └── {infra_metrics_normal,infra_metrics_cpu_spike,network_metrics_latency_spike,
│        security_auth_failure_burst,collector_heartbeat_sequence,incidents_sample,
│        recommendations_sample,egress_audit_sample}.json
└── src/
    ├── App.tsx, main.tsx, index.css, vite-env.d.ts
    ├── app/{router.tsx,navigation.ts}
    ├── api/{client.ts,config.ts}
    ├── components/
    │   ├── layout/AppShell.tsx
    │   ├── common/{PageHeader,DashboardPanel,MetricCard,EmptyState,ModulePage}.tsx
    │   ├── health/StatusBadge.tsx
    │   ├── charts/MetricTimeSeriesChart.tsx
    │   └── egress/.gitkeep
    ├── hooks/{index.ts,useDashboardResource.ts,useDashboardData.ts}
    ├── pages/{OverviewPage,InfrastructurePage,NetworkPage,SecurityPage,
    │          CollectorFleetPage,IncidentsPage,RecommendationsPage,
    │          EgressProofPage,NotFoundPage}.tsx
    ├── types/{index.ts,common.ts,telemetry.ts,health.ts,collector.ts,aiops.ts,egress.ts,api.ts}
    └── utils/.gitkeep
```

`node_modules/` and `dist/` are generated and Git-ignored.

- `main.tsx` mounts `React.StrictMode`; `App.tsx` provides `BrowserRouter`; `app/router.tsx` defines all nine routes under `AppShell` (`Outlet`). `app/navigation.ts` is the single source of truth for sidebar items, labels and header page titles.
- `api/config.ts` is the **only** place reading `import.meta.env`; `api/client.ts` is the single swappable data-source entry point. It now implements `DashboardDataClient` with a mock adapter (fetches the 8 fixtures via `import.meta.env.BASE_URL`, validates the `{status:"ok",data:[...]}` envelope, and throws `ApiClientError` on transport/JSON/contract failures) and a `live` stub that fails explicitly until REST/auth is defined. Components use `dashboardApi` or the named getter functions; `dataSource.mode` is preserved and drives the shell header indicator.
- `vite.config.ts` registers `react()` + `tailwindcss()` and fixes port `5173` (`strictPort`, `host: true`).
- Tailwind v4 is configured via `@tailwindcss/vite`; `src/index.css` uses `@import "tailwindcss";` — no `tailwind.config.js` or PostCSS config needed.
- The unified dashboard shell is implemented: fixed left sidebar (seven primary modules plus an Evidence group for the Egress Proof Panel), sticky top header with project/page title and mock/live indicator, and a responsive `Outlet` content area. The sidebar becomes a drawer on small screens via `AppShell` state; the active item is highlighted with `NavLink`.
- Reusable UI foundation lives under `src/components/`: `PageHeader`, `DashboardPanel`, `MetricCard`, `EmptyState`, `ModulePage` (common), `StatusBadge` (health) and `MetricTimeSeriesChart` (charts). `MetricCard` is presentation-only and renders `—` when no value is supplied; `StatusBadge` covers the four contract health states.
- `OverviewPage.tsx` consumes `useCollectorStatuses`, `useIncidents`, `useSecurityEvents` and `useInfrastructureMetrics`. `HomePage.tsx` was replaced by it. All dashboard pages, including the Egress Proof Panel, are now implemented; no WebSocket code exists.
- `InfrastructurePage.tsx` consumes `useInfrastructureMetrics`, filters envelopes to `event_type === 'infrastructure_metrics'`, sorts by `event_time_utc`, and shows CPU/memory/disk, service availability, service name and the latest sample timestamp from the latest record. Non-finite metric values are omitted from charts and render as `—` in cards.
- `MetricTimeSeriesChart` is one reusable Recharts `LineChart` in a `DashboardPanel`, used for infrastructure CPU/memory/disk and network bandwidth/latency/packet loss. It uses `event_time_utc` as the X-axis key, actual telemetry values on the Y-axis, readable tick/tooltip timestamps, dark styling, a responsive `ResponsiveContainer`, and no new dependencies. Its optional `domain` prop defaults to `[0, 100]` for percentages; callers with other units pass their own (for example `[0, 'dataMax']`). No health classification, anomaly explanation or stale flag is derived by the charts.
- `NetworkPage.tsx` consumes `useNetworkMetrics`, filters envelopes to `event_type === 'network_metrics'`, sorts by `event_time_utc`, and shows latest bandwidth/latency/packet loss, the reported `connectivity_status` (raw contract value, no health mapping), and the latest event timestamp. Its summary panel derives min/max/average for each numeric metric and counts of the three documented connectivity statuses from the available records; non-finite values are excluded and render as `—`.
- `SecurityPage.tsx` consumes `useSecurityEvents`, filters envelopes to `event_type === 'security_events'`, and shows total events (sum of `data.count`), summary count, distinct category/severity counts, latest event timestamp, source/collector/timezone scope, and a table of individual summaries. Severity and category distributions use CSS bars (no new dependency) and are derived only from `severity` and `event_category`; unknown severity strings fall back to a neutral badge. No risk scores, thresholds or attack explanations are invented.
- `CollectorFleetPage.tsx` consumes `useCollectorStatuses` and deduplicates the fixture's status sequence to one snapshot per `collector_id`, chosen by the greatest `last_seen_utc` (invalid timestamps rank below valid ones). It shows unique collector count, online/offline counts, most recent last-seen, health/config distributions and a per-collector inventory table with version, resource CPU/memory, last-seen and snapshot count. `StatusBadge` is used for the four documented health states with a neutral fallback; no `reason`, stale flag or platform field is invented because `CollectorStatus` has none.
- `IncidentsPage.tsx` consumes `useIncidents()` (all records, no query) and shows total incidents, counts for the three documented `IncidentStatus` values, a severity distribution, and a list sorted by `updated_at_utc` descending. The status filter is applied locally to the loaded records so global counts stay accurate; the API also supports `status` filtering. Expandable rows show only recorded fields (tenant, IDs, timestamps, sources, anomaly IDs, recommendation ID). `StatusBadge` is deliberately not used here because it represents health states, not incident status; no priority field or anomaly explanation is invented.
- `RecommendationsPage.tsx` consumes `useRecommendations()` and `useIncidents()` to pair each recommendation with its linked incident via `incident_id`. It shows total recommendations, unique linked incidents, contributing-signal count, latest generation time, a status breakdown derived from linked incidents, confidence min/max/average, and a feed of recommendation cards with verbatim `text`, raw `confidence`, and signal tables (`anomaly_id`, `metric`, `z_score`). The recommendation contract has no status, category or separate action field, so none was invented; summary counts come from all loaded records.
- `EgressProofPage.tsx` consumes `useEgressAudit` and shows audit-record count, unique payload/collector counts, distinct transmitted and redacted field names with occurrence counts, and an audit table with expandable per-record evidence (`fields_sent`, `fields_redacted`, recorded `content_hash`, queued/sent timestamps). The panel explicitly states that a value-level raw-vs-sent comparison is unavailable because the contract holds field names only; no detail response shape or raw values were invented.
- Reusable hooks live in `src/hooks/`: `useDashboardResource` is a generic loader exposing `data`/`loading`/`error`/`refetch`, guarding against post-unmount updates and stale responses; `useDashboardData.ts` provides seven typed wrappers over `dashboardApi`. Optional query objects are supported via a stable primitive key. No new dependencies were added.
- Collector counts on Overview and the Collector Fleet page both use the latest `last_seen_utc` snapshot per `collector_id`, because the collector fixture is a status sequence rather than one row per collector. Health counts use only the four contract `HealthStateValue`s; `reason`/`stale` are not available on `CollectorStatus`.
- `src/types/` holds contract-derived TypeScript types by domain (telemetry, health, collector, aiops, egress, api) with a barrel `index.ts`. Fixtures exist in `public/mock/`; the mock adapter and data hooks are implemented, but REST/WS adapters are not.

## 4. Environment variables and mock/real data strategy

`.env.example`:

```env
VITE_USE_MOCK=true
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/v1/stream
```

- URLs/config are exposed through `frontendConfig` in `src/api/config.ts`; do not hardcode URLs in components.
- `VITE_USE_MOCK` drives both `dataSource.mode` and which `DashboardDataClient` implementation is exported as `dashboardApi` in `src/api/client.ts`.
- Mock JSON lives in `frontend-dashboard/public/mock/` (8 contract-shaped fixtures now present). **Do not create or modify root-level `sample-data/`.**
- Fixture shapes must be derived from `SHARED_CONTRACTS.md` — never invent fields.
- The mock adapter is implemented behind `DashboardDataClient`; the live adapter is an explicit not-implemented stub. Swapping via the config flag requires no component rewrites.
- Components must import from `api/client.ts` only — never fixture JSON directly.
- Do **not** implement actual backend communication in this phase.

## 5. Completed initialization tasks

- [x] Vite + React + TypeScript scaffold inside `frontend-dashboard/`
- [x] Tailwind CSS v4 configured via `@tailwindcss/vite`
- [x] Dependencies installed; lockfile generated
- [x] React Router configured (`BrowserRouter`, `AppRouter`, `AppShell`, home + 404)
- [x] Recharts and Lucide React installed; Lucide used throughout the UI and Recharts used by the infrastructure utilization charts
- [x] Modular folder structure with placeholder `.gitkeep` files
- [x] `.env.example`, `.gitignore`, local `README.md`, `index.html`, TS/Vite config
- [x] Verification: `npm run typecheck` ✅, `npm run build` ✅, dev server HTTP `200` for `/`, `/src/main.tsx`, `/src/index.css`
- [x] No changes outside `frontend-dashboard/`; no Git operations performed
- [x] TypeScript data types in `src/types/` derived from `SHARED_CONTRACTS.md` §§1–14; `npm run typecheck` and `npm run build` verified
- [x] Contract-compliant mock fixtures in `public/mock/` (8 files, 60 records); JSON syntax validated, all egress `payload_id` references resolved, and structures validated against the TypeScript types
- [x] Mock data-access layer in `src/api/client.ts`: typed `DashboardDataClient` getters for infrastructure, network, security, collectors, incidents, recommendations and egress audit; all 8 fixtures consumed; envelope/HTTP/JSON validation with `ApiClientError`; `VITE_USE_MOCK` selects mock or explicit live stub
- [x] Unified dashboard shell and navigation: `AppShell` sidebar + header, `app/navigation.ts`, router with Overview, six module pages, Egress Proof Panel and 404
- [x] Reusable UI foundation: `PageHeader`, `DashboardPanel`, `MetricCard`, `EmptyState`, `ModulePage`, `StatusBadge`
- [x] Route verification: all nine routes render via SSR (`react-dom/server` + `MemoryRouter`); `npm run typecheck` and `npm run build` pass
- [x] Reusable data hooks in `src/hooks/` for all seven resources, with loading/error/empty/refetch and unmount protection
- [x] Overview connected to live mock data: collector total/health/config summary, incident totals, security event total and infrastructure snapshot
- [x] Infrastructure Dashboard: latest-sample metric cards, service availability/name/timestamp, loading/error-with-retry/empty states, and three Recharts utilization-over-time charts via the reusable `MetricTimeSeriesChart`; typecheck, build and `/infrastructure` SSR smoke test pass
- [x] Network Dashboard: latest bandwidth/latency/packet loss/connectivity cards, event timestamp, min/max/average and connectivity-count summary, and three `MetricTimeSeriesChart` charts; optional `domain` prop added to the shared chart without changing infrastructure behaviour; typecheck, build and `/network` SSR smoke test pass
- [x] Security Dashboard: summary cards, severity/category CSS-bar distributions, source scope and newest-first event table; safe handling of non-finite counts and unknown severity strings; typecheck, build and `/security` SSR smoke test pass
- [x] Collector Fleet Dashboard: deduplicated latest-snapshot fleet summary, health/config distributions and collector inventory table using `StatusBadge`; typecheck, build and `/collectors` SSR smoke test pass
- [x] Incidents Dashboard: total/status/severity summary, status filter, incident list sorted by `updated_at_utc` with expandable recorded details; typecheck, build and `/incidents` SSR smoke test pass
- [x] Recommendations Dashboard: recommendation/incident linkage, linked-incident status breakdown, confidence range, and a feed with recommendation text and contributing-signal tables; typecheck, build and `/recommendations` SSR smoke test pass
- [x] Egress Proof Panel: field-name-level sent/redacted evidence, audit summary and expandable audit trail via `useEgressAudit`; documented limitation that no raw values exist; typecheck, build and `/egress` SSR smoke test pass

## 6. Pending implementation tasks

- [ ] Confirm WebSocket payload shapes and egress detail response shape with Member 2
- [ ] Confirm collector fixture interpretation and health-states response shape with Member 2
- [ ] REST + WS adapters in `src/api/client.ts` (requires auth/token flow, WS endpoint and per-type payload shapes)
- [ ] Health-state UI with visible `reason` and stale indication (requires a `HealthState` data source; `StatusBadge` now renders the four documented states on Overview and Collector Fleet)
- [ ] Additional Recharts visualizations only if new contract data warrants them (Security, Collector Fleet, Incidents and Recommendations currently use lists/tables)
- [ ] WebSocket hook with reconnect + optional polling fallback; latency timestamps for measured targets
- [ ] Component tests (`EmptyState` component exists)
- [ ] `frontend-dashboard/Dockerfile` (reference Compose expects it on port 5173)

## 7. Known integration uncertainties

- **WebSocket endpoint:** `API_DOCUMENTATION.md` specifies `WS /v1/stream?token=<auth>`; current env uses `ws://localhost:8000/v1/stream` (no token in URL). Older reference env/Compose mention `ws://localhost:8000/ws`. **Needs confirmation from Member 2.**
- **Authentication:** all endpoints except `/health` require `Authorization: Bearer <token>`. No dashboard-login/session-token endpoint is documented yet. Need Member 2 to define how the browser obtains the token and how the WS token is supplied.
- **Tenant scoping:** `tenant_id` is resolved server-side from the token — never from query params or request bodies.
- **Contract priority:** `SHARED_CONTRACTS.md` is authoritative. `MOCK_DATA_GUIDE.md` is draft/provisional and conflicts with it; ignore conflicting names.
- **Flag name:** use `VITE_USE_MOCK` (some reference docs mention `USE_MOCK`).
- `npm ls` shows harmless `extraneous` optional WASM helper packages from Tailwind v4's oxide on this Linux environment; builds pass cleanly.
- **Raw vs sent:** the contract contains no raw payload object/values; `fields_redacted` is a list of field names only. The raw side of the Egress Proof Panel cannot be typed from the contract as-is.
- **WebSocket payloads:** only `type`, `tenant_id`, `payload` and the closed `type` enum are specified. Per-type payload shapes are not defined, so `WebSocketMessage<TPayload>` is generic.
- **Open string fields:** `event_category`, anomaly/signal `metric`, and `error_code` are documented with examples or "common values", not closed enums — typed as `string`.
- **Reused enums:** incident `severity` reuses the §4 `Severity` enum and collector `health_state` reuses the §10 `HealthStateValue` enum; §§6–7 do not restate them. Confirm with Member 2 if different sets are intended.
- All implemented contract fields are required and non-nullable; the contract marks no optional fields in these structures.
- **Collector fixture interpretation:** `collector_heartbeat_sequence.json` uses `CollectorStatus` (§6) snapshots, not §5 heartbeat envelopes, so it can carry `health_state` and back the fleet dashboard. Confirm this interpretation with Member 2.
- **Health states:** no `health_states` fixture was requested; the four states are covered through `CollectorStatus.health_state`. The `/v1/health-states` response shape is not fully specified in the contract, so no separate fixture was invented.
- **Anomalies:** no standalone anomalies fixture was requested. Anomaly IDs are consistent across `incidents_sample.json` and `contributing_signals` in `recommendations_sample.json`; full anomaly objects are not stubbed.
- **Egress list only / detail response:** `egress_audit_sample.json` matches `GET /v1/egress-audit` (array of §11 records). `SHARED_CONTRACTS.md` defines `EgressAudit` (§11) and the telemetry envelope (§1) separately but no wrapper for `GET /v1/egress-audit/{payload_id}`; the combined detail response remains undefined and was not invented.
- **Tenant/IDs:** `tenant_acme`, `coll_bengaluru_01`, `src_7f3a9c` and payload UUID style come from `SHARED_CONTRACTS.md` examples; no auth tokens or new tenant data were invented.
