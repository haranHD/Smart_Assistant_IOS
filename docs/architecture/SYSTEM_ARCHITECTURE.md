# System Architecture — Smart Note Assistant

## 1. High-Level Architecture

Smart Note Assistant follows a **modular monolithic backend** paired with a **feature-based iOS mobile client**, sharing strict TypeScript contracts and Zod validation schemas via workspace packages.

```mermaid
flowchart LR
    iPhone["iPhone App (Expo / React Native)"]
    SQLite["Expo SQLite (Local Persistence)"]
    SecureStore["Expo SecureStore / Face ID"]
    API["Express REST API (Modular Monolith)"]
    Postgres["PostgreSQL (Docker / Prisma ORM)"]

    iPhone <--> SQLite
    iPhone <--> SecureStore
    iPhone <-->|"HTTPS / JSON (/api/v1)"| API
    API <-->|"Prisma Client"| Postgres
```

## 2. Monorepo Workspace Layout

- `apps/mobile`: React Native + Expo SDK 58 iOS application using Expo Router (`app/`) and feature-driven modules (`src/features/`).
- `apps/api`: Express + TypeScript REST API organized into independent business modules (`src/modules/<module>/`) with Controller -> Service -> Repository separation.
- `packages/shared-types`: Shared TypeScript domain and response envelope types.
- `packages/contracts`: Versioned API route constants (`/api/v1/*`), error codes, and payload interfaces.
- `packages/validation`: Shared Zod schemas and error formatters supporting UTF-8 Tamil & English text.

## 3. Backend Module Pattern

Every backend module follows a strict 7-file boundary:

1. `*.routes.ts`: Express router bindings.
2. `*.controller.ts`: HTTP request/response handling (no direct DB queries).
3. `*.service.ts`: Business rules and orchestration.
4. `*.repository.ts`: Prisma database access.
5. `*.schema.ts`: Zod validation schemas.
6. `*.mapper.ts`: Entity-to-API contract mapping.
7. `*.types.ts`: Module interfaces for dependency injection and testing.

## 4. Mobile Communication & Physical iPhone Networking

- The mobile Axios client reads `EXPO_PUBLIC_API_BASE_URL`.
- During physical iPhone testing over local Wi-Fi, `EXPO_PUBLIC_API_BASE_URL` must reference the developer machine's LAN IPv4 address (for example `http://192.168.x.x:4000`) rather than `localhost`.
- PostgreSQL is never exposed directly to the mobile client.

## 5. Voice Assistant Logical Pipeline (Planned for Phase 2 / Phase 6)

```text
Voice Input -> Audio Capture -> Speech-to-Text (Provider Interface)
-> Rule-Based NLP Engine -> Intent & Entity Extraction -> Zod Validation
-> User Confirmation -> Module Action -> Local/API Persistence
```
