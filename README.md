<!-- markdownlint-disable MD013 -->
# PTTS SmartSensor IoT Dashboard

[![Next.js](https://img.shields.io/badge/Next.js-16.x-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.x-2D3748?style=flat-square&logo=prisma)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791?style=flat-square&logo=postgresql)](https://postgresql.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-Private-red?style=flat-square)](./LICENSE)

Web-based industrial monitoring platform for **PT Prima Tekindo Tirta
Sejahtera**. It presents ABB / RONDS SmartSensor telemetry in a
browser-based SCADA/HMI console (branded **PTTS EdgeCore** in the UI),
built on Next.js App Router with Prisma ORM and PostgreSQL.

## System overview

Data flow: `Sensor → ABB Cloud → Next.js (Prisma) → PostgreSQL → Dashboard`

- ABB / RONDS SmartSensors produce telemetry (MQTT / REST).
- The ABB Ability Condition Monitoring (Powertrain) API is the cloud
  gateway for asset and time-series data, authenticated via ABB CIAM
  (OAuth2 client credentials).
- This Next.js app serves the UI and API routes on port 3000. Most API
  routes read and write PostgreSQL directly through Prisma; `/api/reports`
  forwards to an external backend service.
- PostgreSQL acts as the data store for telemetry, alarms, assets,
  configuration and users.

### Documentation

- [API Service Contract](./docs/API_CONTRACT.md) — REST contract the
  external (NestJS) backend must implement
- [PostgreSQL Schema](./docs/DATABASE_SCHEMA_POSTGRES.md) — formal
  database structure
- [ABB Integration Guide](./docs/ABB_INTEGRATION_GUIDE.md) — backend
  driver implementation
- [ABB CIAM Authentication](./docs/ABB_CIAM_AUTHENTICATION_MASTER.md) —
  OAuth2 identity flow
- [Security Report](./docs/SECURITY_REPORT.md) — security review notes

## Application routes

### Public

| Route | Description |
| --- | --- |
| `/login` | Credential login; sets the `ptts-session` httpOnly JWT cookie |
| `/select-mode` | Post-login console picker (SmartSensor or Operations console) |

### Console (`/console/*`, session required)

| Route | Description |
| --- | --- |
| `/console/operations` | Live operations dashboard: KPI cards, trend chart, link/health summaries |
| `/console/condition` | SmartSensor condition monitoring view |
| `/console/devices` | Asset registry with ISO 10816 vibration threshold calculator |
| `/console/events` | Alarm log with acknowledge and CSV export |
| `/console/analytics` | Periodic report generation with PDF export via browser print |
| `/console/settings` | Admin-only: user management, API keys, notification channels |
| `/console/topology` | Draft template — asset topology map |
| `/console/automation` | Draft template — automation workflow mock |
| `/console/historian` | Draft template — time-series browser |
| `/console/ai` | Draft template — intelligence layer |
| `/console/plugins` | Draft template — plugin marketplace |
| `/console/system` | Draft template — runtime operations |

### Legacy routes

All routes under `/dashboard/*` redirect to `/select-mode` or their
`/console` equivalents:

| Legacy route | Redirects to |
| --- | --- |
| `/dashboard` | `/select-mode` |
| `/dashboard/monitoring` | `/console/operations` |
| `/dashboard/smartsensor` | `/console/condition` |
| `/dashboard/assets` | `/console/devices` |
| `/dashboard/alerts` | `/console/events` |
| `/dashboard/reports` | `/console/analytics` |
| `/dashboard/settings` | `/console/settings` |

The root path `/` redirects to `/login` when unauthenticated and
`/select-mode` when authenticated.

## API routes (this app)

All routes require a valid `ptts-session`; write operations marked admin
also require the `admin` role.

| Method | Route | Implementation |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Telemetry aggregation, KPIs, alarms — Prisma; syncs assets/telemetry from the ABB Powertrain API for non-demo organizations |
| `POST` | `/api/dashboard` | Batch telemetry ingestion (MQTT bridge payload) — Prisma |
| `GET` | `/api/config` | Read system config and stored API keys — Prisma |
| `POST` | `/api/config` | Save API keys, notification channels, settings (admin) — Prisma |
| `GET` | `/api/assets` | List assets — Prisma |
| `POST` | `/api/assets` | Create asset (admin) — Prisma |
| `PATCH` | `/api/assets` | Update vibration thresholds by `tagId` — Prisma |
| `GET` | `/api/alarms/count` | Unacknowledged alarm counts by severity — Prisma |
| `GET` | `/api/organizations` | Demo scope plus organizations discovered via ABB CIAM |
| `GET` | `/api/changelog` | Serves `CHANGELOG.md` content |
| `POST` | `/api/integration/test` | Provider API-key connectivity test (admin); RONDS validation is simulated |
| `POST` | `/api/integration/notify-test` | Telegram / WhatsApp notification test |
| `GET` | `/api/reports?period={period}` | Proxies to the external backend with retry |

Valid report periods: `daily`, `weekly`, `monthly`, `3months`, `6months`,
`12months`.

## External backend contract

The client data layer (`src/lib/apiClient.ts`) resolves each service base
URL from `NEXT_PUBLIC_<SERVICE>_SERVICE_URL`, falling back to
`NEXT_PUBLIC_API_BASE_URL`, and retries transient failures (HTTP 502/503,
network errors). The external backend (e.g. the NestJS service in
`ptts-iot-backend`, default `http://localhost:3001`) is expected to
implement the contract in [docs/API_CONTRACT.md](./docs/API_CONTRACT.md):

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Telemetry aggregation, KPIs, system status |
| `GET` | `/api/config` | Read stored API keys |
| `POST` | `/api/config` | Store API keys |
| `GET` | `/api/reports?period={period}` | Aggregated report data per period |
| `PATCH` | `/api/alarms/{id}/ack` | Acknowledge an alarm |
| `GET` | `/api/assets/{id}` | Asset detail |
| `PUT` | `/api/assets/{id}` | Update asset data |

## Quick start

See [SETUP.md](./SETUP.md) for the full setup guide. Requirements:
Node.js 18+, PostgreSQL 14+.

```env
# .env.local — required
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ptts_iot
AUTH_SECRET=...            # JWT HS256 signing secret
MASTER_KEY_SECRET=...      # secret used to derive the AES-256-GCM key
AUTH_SALT=...              # salt for key derivation

# external backend (reports route + service endpoints above)
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

Optional environment variables:

- `NEXT_PUBLIC_{TELEMETRY,REPORTS,CONFIG,ALARMS,ASSETS}_SERVICE_URL` —
  per-service overrides for `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_FEATURE_{REPORTS,ALARMS_ACK,ASSET_TOPO_MAP,MQTT_PUSH}` —
  feature flags
- `ABB_CLIENT_ID` / `ABB_CLIENT_SECRET` — ABB CIAM credentials
- `MAXUN_ENDPOINT` — Maxun bridge endpoint (default `http://localhost:8080/api/v1`)

```bash
npm install
npx prisma generate       # also run automatically by npm run build
npx prisma db push        # or apply prisma/schema.sql manually
npm run seed              # seeds the admin user, demo assets and system config
npm run dev               # http://localhost:3000 → redirects to /login
```

The external backend on port 3001 is only needed for `/api/reports` and
the service endpoints listed above:

```bash
cd ../ptts-iot-backend && npm run start:dev
```

**Default credentials:** `admin` / `admin` (seeded). Additional users with
`operator` or `engineer` roles are created from `/console/settings`
(admin only).

## Project structure

```text
/
├── src/
│   ├── app/
│   │   ├── api/            ← API routes (Prisma; /api/reports proxies to the backend)
│   │   ├── console/        ← EdgeCore console pages
│   │   ├── dashboard/      ← legacy redirects to /console
│   │   ├── login/          ← login page
│   │   ├── select-mode/    ← console picker
│   │   └── actions/        ← server actions (auth, CIAM)
│   ├── components/         ← UI components
│   ├── lib/                ← apiClient, session, security, Prisma, types
│   └── services/           ← asset/telemetry services, ABB + Maxun bridges
├── prisma/                 ← schema, SQL dump, seed script
├── docs/                   ← API contract, DB schema, ABB guides, security report
├── tests/                  ← manual API test helpers (not wired to a runner)
├── SETUP.md                ← full setup guide
├── ARCHITECTURE.md         ← system architecture spec
└── CHANGELOG.md            ← change history
```

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16.2.3, React 19, TypeScript 5, Tailwind CSS 4 |
| Charts | Recharts |
| Auth | Scrypt (per-user salt) + JWT (jose, HS256), httpOnly cookie |
| Backend | Next.js API routes + server actions, Prisma 7 ORM (`pg` adapter) |
| Database | PostgreSQL 14+ |
| Broker | MQTT cloud broker — planned (see ARCHITECTURE.md) |

## Reports

- Periods: `daily`, `weekly`, `monthly`, `3months`, `6months`, `12months`
- Content: aggregated AVG/MAX temperature and vibration per asset,
  uptime, alarm counts
- Data source: aggregation by the external backend over PostgreSQL
- Export: PDF via browser print on `/console/analytics`; UTF-8 CSV alarm
  export on `/console/events`

## Database schema

Tables defined in [prisma/schema.prisma](./prisma/schema.prisma) (formal
spec: [docs/DATABASE_SCHEMA_POSTGRES.md](./docs/DATABASE_SCHEMA_POSTGRES.md)):

```text
ptts_users          — user registry (admin, operator, engineer roles)
ptts_assets         — asset registry with per-asset vibration limits
ptts_telemetry      — time-series temperature and vibration data
ptts_alarms         — alarm log with acknowledgment state
ptts_system_config  — API keys, notification channels, UI settings
```

## Security

- JWT session (HS256 via `jose`), 60-minute expiry, `ptts-session`
  httpOnly cookie
- Scrypt password hashing with a per-user random salt; legacy SHA-256
  hashes are migrated on successful login
- Stored API keys and notification tokens encrypted with AES-256-GCM
- Session enforcement in the request proxy and per-section layouts;
  `admin` role required for user management, config writes and asset
  creation
- Security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy
- Parameterized queries via Prisma — no raw SQL in application code

## External references

- [ABB Ability Condition Monitoring API](https://api.conditionmonitoring.motion.abb.com/swagger/index.html?urls.primaryName=Cloud+Interface+for+ABB+Ability+Condition+Monitoring+for+powertrains+account)
- [ISO 10816-3 Vibration Standard](https://www.iso.org/standard/17588.html)
