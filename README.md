<div align="center">

```
██████╗ ████████╗████████╗███████╗
██╔══██╗╚══██╔══╝╚══██╔══╝██╔════╝
██████╔╝   ██║      ██║   ███████╗
██╔═══╝    ██║      ██║   ╚════██║
██║        ██║      ██║   ███████║
╚═╝        ╚═╝      ╚═╝   ╚══════╝
  SmartSensor · Industrial IoT Platform v2.0.0
```

**PT PRIMA TEKINDO TIRTA SEJAHTERA**

[![Next.js](https://img.shields.io/badge/Next.js-16.x-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.x-2D3748?style=flat-square&logo=prisma)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791?style=flat-square&logo=postgresql)](https://postgresql.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-Private-red?style=flat-square)]()

> **Web-Based Industrial Monitoring System** — connects ABB / RONDS sensor data in real time to a browser-based SCADA/HMI dashboard, built on full-stack Next.js (Prisma ORM) and a PostgreSQL database.

</div>

---

## ⚡ System Architecture

```
[ ABB / RONDS Smart Sensor ]
           │  (MQTT / REST)
           ▼
  ┌─────────────────────┐
  │  ABB Powertrain API  │  ← Cloud Gateway (CIAM OAuth2)
  └────────┬────────────┘
           │
           ▼
  ┌─────────────────────┐
  │  Next.js Full-Stack  │  ← port 3000
  │  App Router + Prisma │     Direct PostgreSQL
  │  - API Routes        │     (Telemetry, Config,
  │  - Server Actions    │      Alarms, Assets, Reports)
  │  - ABB Bridge        │
  └────────┬────────────┘
           │
           ▼
  ┌─────────────────────┐
  │  PostgreSQL          │  ← Supabase / Local
  └─────────────────────┘
```

> **Cross-Domain Mapping:**
> `Sensor` → `ABB Cloud` → `Next.js (Prisma)` → `PostgreSQL (Historian)` → `Dashboard (HMI/SCADA)`

### 📄 Standardized Documentation
- [**API Service Contract**](./docs/API_CONTRACT.md) — Specs for NestJS Developers
- [**PostgreSQL Schema**](./docs/DATABASE_SCHEMA_POSTGRES.md) — Formal DB Structure
- [**ABB Integration Guide**](./docs/ABB_INTEGRATION_GUIDE.md) — Backend Driver Implementation

---

## 🖥️ Pages & Features

| **Overview** | `/dashboard` | KPI cards, Multi-metric trend chart with selector, Machine health logic |
| **Assets** | `/dashboard/assets` | Complete asset inventory + ISO 10816 threshold calculator |
| **Alarms** | `/dashboard/alerts` | Active alarm log + history, ACK & export |
| **Reports** | `/dashboard/reports` | Periodic report generator (daily to yearly) with PDF & CSV export |
| **Config** | `/dashboard/settings` | Admin-only User Management, API Key configuration, API docs |
| **Login** | `/login` | High-contrast industrial splash screen + JWT Auth |

---

## 🚀 Quick Start

See [SETUP.md](./SETUP.md) for the complete backend + database setup guide.

```bash
# 1. Start the backend first (port 3001)
cd ../ptts-iot-backend && npm run start:dev

# 2. Install frontend dependencies
npm install

# 3. Start the development server (port 3000)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app automatically redirects to `/login`.

**Default Credentials:**
| Username | Password | Role |
|---|---|---|
| `admin` | `admin` | Administrator |
| `operator` | `operator` | Operator |
| `engineer` | `engineer` | Engineer |

---

## 🔌 Backend Integration

This dashboard connects to the **NestJS backend** running at `localhost:3001`. All Next.js API routes act as proxies to the backend with automatic retry logic.

```env
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### Endpoint Backend (NestJS):

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard` | Telemetry aggregation + KPI + system status |
| `GET` | `/api/config` | Read the stored API Key |
| `POST` | `/api/config` | Save the API Key |
| `GET` | `/api/reports?period={period}` | Aggregated data per period |
| `PATCH` | `/api/alarms/{id}/ack` | Acknowledge alarm |
| `GET` | `/api/assets/{id}` | Asset details |
| `PUT` | `/api/assets/{id}` | Update asset data |

> Valid periods: `daily`, `weekly`, `monthly`, `3months`, `6months`, `12months`

---

## 📁 Project Structure

```
/
├── src/                  ← Production code
│   ├── app/              ← Next.js App Router
│   │   ├── api/          ← Proxy routes to the NestJS backend
│   │   │   ├── dashboard/route.ts
│   │   │   ├── config/route.ts
│   │   │   └── reports/route.ts
│   │   └── dashboard/    ← SCADA pages
│   ├── components/       ← Modular UI components
│   └── lib/
│       ├── apiClient.ts  ← Centralized data service layer
│       ├── types.ts      ← All TypeScript interfaces
│       └── session.ts    ← JWT session handler
├── SETUP.md              ← Complete setup guide (DB, backend, frontend)
├── ARCHITECTURE.md       ← System architecture specification
└── CHANGELOG.md          ← Change history
```

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16, TypeScript, Tailwind CSS |
| **Chart** | Recharts (drill-down zoom support) |
| **Auth** | Scrypt (per-user salt) · JWT, HTTPOnly Cookie |
| **Backend** | Next.js API Routes + Server Actions, Prisma ORM |
| **Database** | PostgreSQL 14+ |
| **Broker (Planned)** | MQTT Cloud Broker |
| **Deploy** | Vercel (Frontend), Railway / Render (Backend) |

---

## 📊 Report Generator

Automated reporting feature following the **PT Prima Tekindo Tirta Sejahtera** standard:

- **Periods**: 1 day, 7 days, 30 days, 3 months, 6 months, 12 months
- **Report Contents**: AVG/MAX temperature & vibration per asset, uptime %, alarm count
- **Data Source**: Real-time aggregation from PostgreSQL via NestJS
- **Export**: PDF (via print) + CSV (UTF-8, Excel-compatible)

---

## 🗃️ Database Schema

```sql
assets       — Asset registry with real-time status
telemetry    — Time-series temperature & vibration data
alarm        — Alarm log with acknowledged status
system_config — API key configuration & system settings
```

Full details in [SETUP.md](./SETUP.md#database-schema).

---

## 🔐 Security

- JWT session with a 60-minute expiry
- `httpOnly` cookie — not accessible to JavaScript
- Scrypt industrial-grade password hashing
- SQL Injection protection via TypeORM parameterized queries
- CORS is explicitly configured — only allowed origins are accepted
- All data flows through the API layer — **no direct DB access from the frontend**

---

## 🔗 External API References

- [ABB Ability Condition Monitoring API](https://api.conditionmonitoring.motion.abb.com/swagger/index.html?urls.primaryName=Cloud+Interface+for+ABB+Ability+Condition+Monitoring+for+powertrains+account)
- [ISO 10816-3 Vibration Standard](https://www.iso.org/standard/17588.html)

---

---

<div align="center">

**PTTS SmartSensor IoT Platform · v2.0.0**
*Full-stack: Next.js + Prisma + PostgreSQL + ABB Powertrain API*

`Sensor → ABB Cloud → Next.js (Prisma) → PostgreSQL → Dashboard`

</div>
