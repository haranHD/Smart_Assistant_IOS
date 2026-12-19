# Development Roadmap — Smart Note Assistant

## Phase 1 — Project Foundation _(Current Phase)_

- Monorepo initialization (`pnpm` workspaces, shared TypeScript packages, ESLint, Prettier)
- Express TypeScript backend with `/api/v1/health`, `/api/v1/health/ready`, Swagger/OpenAPI, Pino, Helmet, CORS, rate limiting
- Prisma schema baseline & PostgreSQL Docker Compose configuration
- Expo SDK 58 mobile foundation with 4-tab navigation, Settings screen, EN/TA localization, Light/Dark theme, Axios + TanStack Query API client, reusable UI kit, and EAS config
- Documentation & Phase 1 validation suite

## Phase 2 — Technical Proof of Concept _(Next Recommended Phase)_

- Physical iPhone Expo Development Build
- English, Tamil, and Tanglish speech recognition benchmarking
- Face ID / Touch ID (`expo-local-authentication`) and `expo-secure-store` verification
- Local notification scheduling verification (`expo-notifications`)
- Expo SQLite Unicode read/write verification

## Phase 3 — Professional UI/UX Implementation

- Finalize client-approved UI design system
- Build complete four module screens, create/edit modals, and Settings/Security screens

## Phase 4 — Database and Core Business Logic

- To-Do CRUD & unified normal + recurring occurrence presentation
- Repetitive task recurrence engine & duplicate-safe occurrence tracking
- Details Task CRUD & bilingual search/pinning
- Reminder CRUD & notification lifecycle rules

## Phase 5 — Frontend and Backend Integration

- Connect mobile repositories/TanStack Query hooks to versioned REST APIs
- Implement offline persistence & approved synchronization/conflict-resolution policies

## Phase 6 — Voice Assistant Integration

- Integrate verified speech-to-text provider
- Implement custom TypeScript bilingual rule-based NLP engine and confirmation workflow

## Phase 7 — Security and Notifications

- Implement app lock, auto-lock, background privacy blur, and local iOS reminder scheduling

## Phase 8 — Testing and Deployment

- End-to-end QA on physical iPhone devices, Tamil/English validation, TestFlight, and App Store release upon client sign-off
