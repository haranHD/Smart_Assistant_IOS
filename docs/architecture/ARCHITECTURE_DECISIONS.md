# Architecture Decision Records (Phase 1)

## ADR-001: pnpm Workspaces Monorepo with Hoisted Linking

- **Decision**: Use `pnpm` workspaces (`apps/*`, `packages/*`) with `node-linker=hoisted` in `.npmrc` and Metro `watchFolders` in `apps/mobile/metro.config.js`.
- **Rationale**: Ensures consistent dependency resolution across backend, mobile, and shared packages while avoiding Metro symlink resolution issues on Windows.
- **Status**: Adopted (Phase 1).

## ADR-002: Modular Monolithic Backend (Express + TypeScript + Prisma)

- **Decision**: Implement `apps/api` as a modular monolith using Express 5, TypeScript strict mode, Prisma ORM 6 (`6.19.x` stable), Zod validation, and Pino logging.
- **Rationale**: Enforces clean Controller -> Service -> Repository boundaries without premature microservice overhead. Prisma 6 LTS was chosen over Prisma `8.0.0-rc` pre-release to guarantee production stability.
- **Status**: Adopted (Phase 1).

## ADR-003: Expo SDK 58 + Development Builds for iOS Target

- **Decision**: Configure `apps/mobile` using Expo SDK 58, Expo Router (`app/`), TypeScript strict mode, and EAS `development` / `preview` / `production` profiles.
- **Rationale**: App-specific permission prompts, custom native modules and future Face ID testing need an app-specific binary. Expo Go supports the current audio capture and local notifications. Transcription runs on the server. See the [iPhone compatibility audit](../audit/IPHONE-2026-12-21.md).
- **Status**: Adopted (Phase 1); temporary `com.smartnoteassistant.app` bundle ID pending client Apple Developer account approval.

## ADR-004: Provider-Independent Speech Interface (Deferred Native Binding)

- **Decision**: Define `SpeechRecognitionProvider` TypeScript interface in `apps/mobile/src/services/speech/speech.types.ts` without installing an unverified speech package in Phase 1.
- **Rationale**: Speech provider selection (Apple Speech Framework vs. Google Cloud STT vs. Whisper) requires real-device English, Tamil, and Tanglish testing in Phase 2.
- **Status**: Adopted (Phase 1).

## ADR-005: Deferred Authentication & Cloud Sync Schemas

- **Decision**: Omit user auth tables and sync conflict-resolution schemas from Phase 1 Prisma migrations and mobile login flows.
- **Rationale**: Client authentication and sync conflict policies remain pending approval.
- **Status**: Adopted (Phase 1); pending client confirmation.
