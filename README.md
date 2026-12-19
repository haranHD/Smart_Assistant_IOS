# Smart Note Assistant

Smart Note Assistant supports tasks, recurring schedules, bilingual notes and reminders.

**Phase 2.1** - [Profile and Settings validation](docs/testing/PHASE_2_1_VALIDATION.md)

**Phase 2 development** - Follow the [Windows setup and validation report](docs/testing/PHASE_2_VALIDATION.md) for local PostgreSQL and the mobile client. The original Phase 1 instructions below describe the earlier Docker workflow.

---

## 1. Project Overview

Smart Note Assistant provides four dedicated productivity modules inside a native-style iOS interface:

1. **To-Do** (default landing screen) — normal tasks and active repetitive task occurrences in one clean list without date clutter.
2. **Repetitive Task** — daily, weekly, monthly, custom, and weekday schedules with pause/resume and individual occurrence completion.
3. **Details Task** — long-form bilingual notes preserving original Tamil and English Unicode content.
4. **Reminder** — one-time and recurring local iOS notifications linked to tasks or standalone reminders.

A globally accessible **Voice Assistant** button is reserved across all four primary modules, while **Settings** (language switching, appearance, diagnostics) lives outside the primary tab bar.

---

## 2. Technology Stack

- **Mobile (`apps/mobile`)**: React Native `0.88`, Expo SDK `58`, Expo Router, TypeScript (strict), Zustand, TanStack Query, Axios, React Hook Form, Zod, Expo SQLite, `i18next` / `react-i18next`, Expo Localization, Lucide React Native, Expo SecureStore, Expo Local Authentication, Expo Notifications.
- **Backend (`apps/api`)**: Node.js LTS, Express `5`, TypeScript (strict), Prisma ORM `6`, PostgreSQL `16`, Zod, Pino, Helmet, CORS, `express-rate-limit`, Swagger/OpenAPI.
- **Shared Packages (`packages/*`)**: `@smart-note/shared-types`, `@smart-note/contracts`, `@smart-note/validation`.
- **Infrastructure**: pnpm Workspaces, Docker & Docker Compose, ESLint, Prettier, Vitest, Supertest, GitHub Actions CI.

---

## 3. Repository Architecture

```text
Smart_NotePad_IOS/
├── apps/
│   ├── mobile/          # Expo SDK 58 iOS application
│   └── api/             # Express + TypeScript modular monolithic REST API
├── packages/
│   ├── shared-types/    # Shared TypeScript interfaces and enums
│   ├── contracts/       # Versioned API routes, error codes, DTO contracts
│   └── validation/      # Shared Zod schemas and error formatting
├── infrastructure/
│   └── database/        # PostgreSQL initialization SQL scripts
├── docs/
│   ├── requirements/
│   ├── architecture/
│   ├── testing/
│   └── DEVELOPMENT_ROADMAP.md
├── .github/workflows/   # CI validation workflow
├── docker-compose.yml   # Local PostgreSQL service
└── pnpm-workspace.yaml
```

---

## 4. Development Prerequisites

- **Node.js** `>= 22` (Active LTS)
- **pnpm** `>= 10` (`npm install -g pnpm`)
- **Docker Desktop** (for local PostgreSQL)
- **Expo CLI / EAS CLI** (`npx expo`, `npx eas-cli`)
- **Physical iPhone** (for Phase 2+ Development Build testing; macOS + Xcode or EAS Cloud Build required to compile iOS binaries)

> **Windows PowerShell Note:** If `pnpm` or `npm` fails with a `.ps1` execution policy error, run:
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---

## 5. Dependency Installation

From the repository root:

```bash
pnpm install
pnpm build:packages
pnpm db:generate
```

---

## 6. PostgreSQL Setup (Docker)

1. Copy the root environment template:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL:
   ```bash
   pnpm db:up
   ```
3. Verify the container is healthy:
   ```bash
   docker compose ps
   ```
4. Stop PostgreSQL when finished:
   ```bash
   pnpm db:down
   ```

---

## 7. Environment Variable Configuration

| File                       | Purpose                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `.env.example`             | Root PostgreSQL, API, and Mobile variables                                          |
| `apps/api/.env.example`    | Backend `PORT`, `HOST`, `LOG_LEVEL`, `CORS_ORIGINS`, `RATE_LIMIT_*`, `DATABASE_URL` |
| `apps/mobile/.env.example` | Mobile `EXPO_PUBLIC_API_BASE_URL` and `EXPO_PUBLIC_APP_ENV`                         |

Copy `apps/api/.env.example` to `apps/api/.env` and `apps/mobile/.env.example` to `apps/mobile/.env`, then update values for your machine.

---

## 8. Backend Startup Commands

```bash
# Build shared packages first (if not already built)
pnpm build:packages

# Start Express API in watch mode
pnpm dev:api
```

Implemented Phase 1 endpoints:

- `GET /api/v1/health` — Liveness check
- `GET /api/v1/health/ready` — PostgreSQL readiness check
- `GET /api/v1/docs` — Swagger / OpenAPI UI
- `GET /api/v1/docs.json` — OpenAPI JSON specification

---

## 9. Mobile Startup Commands

```bash
# Start Expo Metro bundler
pnpm dev:mobile

# Or start targeting Expo Development Client
pnpm --filter mobile dev:client
```

---

## 10. Physical iPhone Testing Instructions

1. Ensure your iPhone and development computer are on the **same Wi-Fi network**.
2. Find your computer's local IPv4 address (for example `192.168.1.42`).
3. In `apps/mobile/.env`, set:
   ```env
   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.42:4000
   ```
   _(Never use `localhost` or `127.0.0.1` for a physical iPhone; on iOS, `localhost` resolves to the iPhone itself.)_
4. Ensure `apps/api` is running on `API_HOST=0.0.0.0` and Windows Firewall allows inbound TCP traffic on port `4000` for your private network.
5. Open the app on your iPhone (via Expo Development Build), tap the **Settings** gear icon, and tap **Check API Health** to verify end-to-end connectivity.

---

## 11. Expo EAS Development Build Instructions

`apps/mobile/eas.json` defines `development`, `development-simulator`, `preview`, and `production` profiles.

```bash
cd apps/mobile
npx eas login
npx eas build --profile development --platform ios
```

Once built and installed on your registered iPhone, start Metro with:

```bash
pnpm --filter mobile dev:client
```

---

## 12. Available Development Scripts

| Script                              | Description                                         |
| ----------------------------------- | --------------------------------------------------- |
| `pnpm dev:api`                      | Run Express API in watch mode                       |
| `pnpm dev:mobile`                   | Start Expo development server                       |
| `pnpm build:packages`               | Compile `@smart-note/*` shared workspace packages   |
| `pnpm build:api`                    | Compile Express backend to `apps/api/dist`          |
| `pnpm build`                        | Build shared packages and backend API               |
| `pnpm typecheck`                    | Run TypeScript `tsc --noEmit` across all workspaces |
| `pnpm lint`                         | Run ESLint across the monorepo                      |
| `pnpm format` / `pnpm format:check` | Format or verify formatting with Prettier           |
| `pnpm test`                         | Run backend and mobile unit/integration tests       |
| `pnpm db:generate`                  | Generate Prisma Client                              |
| `pnpm db:validate`                  | Validate `apps/api/prisma/schema.prisma`            |
| `pnpm db:up` / `pnpm db:down`       | Start or stop Docker PostgreSQL                     |

---

## 13. Current Project Status

- **Phase 1 (Project Foundation)**: Implemented.
- **Documentation**:
  - [Project Requirements](docs/requirements/PROJECT_REQUIREMENTS.md)
  - [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
  - [Database Design](docs/architecture/DATABASE_DESIGN.md)
  - [Architecture Decisions](docs/architecture/ARCHITECTURE_DECISIONS.md)
  - [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
  - [Phase 1 Validation Report](docs/testing/PHASE_1_VALIDATION.md)

---

## 14. Known Limitations

- Business CRUD modules (To-Do, Repetitive Task, Details Task, Reminder), Voice Assistant STT/NLP, Face ID lock, and cloud sync are intentionally deferred to Phases 2–7.
- Temporary iOS bundle identifier (`com.smartnoteassistant.app`) is configured until client Apple Developer credentials are supplied.
- Local PostgreSQL startup via Docker requires Docker Desktop to be installed and running on the host machine.
