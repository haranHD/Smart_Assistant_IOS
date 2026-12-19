# Project Requirements — Smart Note Assistant

> **Document Status:** Phase 1 Foundation Baseline  
> **Platform Scope:** iOS (Primary); Android deferred beyond initial release  
> **Languages:** English (`en`) and Tamil (`ta`)

---

## 1. Confirmed Client Requirements

1. **Application Purpose**: iOS productivity application for creating, organizing, and managing daily tasks, repetitive activities, detailed notes, and reminders via voice commands and manual keyboard input.
2. **Exact Four-Tab Navigation**:
   - **To-Do** (default landing screen)
   - **Repetitive Task**
   - **Details Task**
   - **Reminder**
   - No separate Home/Dashboard tab and no separate Voice Assistant tab.
3. **To-Do Module Rules**:
   - Unified view showing normal tasks and applicable repetitive task occurrences (distinguished by a minimal repeat icon).
   - No task dates and no calendar/date-based grouping on the To-Do screen.
4. **Repetitive Task Module Rules**:
   - Daily, weekly, monthly, custom, and specific weekday recurrences; pause/resume; individual occurrence completion without permanently completing parent recurrence; no duplicate occurrences.
5. **Details Task Module Rules**:
   - Long-form notes with title, description, search, pinning, local persistence, and strict preservation of original Tamil/English Unicode text (no auto-translation).
6. **Reminder Module Rules**:
   - One-time and recurring reminders, enable/disable, linking to tasks/repetitive tasks, local iOS notifications (schedule, cancel, reschedule).
7. **Bilingual Support**:
   - Switchable English and Tamil interface via Settings; Tamil Unicode preserved end-to-end across Mobile, SQLite, REST API, and PostgreSQL.
8. **Stage-by-Stage Delivery**:
   - Strictly phased roadmap (Phases 1–8). Phase 1 covers only project foundation.

---

## 2. Proposed Technical Decisions (Implemented in Phase 1)

- **Monorepo**: `pnpm` workspaces (`apps/mobile`, `apps/api`, `packages/*`).
- **Mobile Stack**: Expo SDK 58, Expo Router, TypeScript strict mode, Zustand (UI state), TanStack Query (server state), Axios, React Hook Form + Zod, `expo-sqlite`, `i18next` + `react-i18next` + `expo-localization`, `lucide-react-native`, `expo-secure-store`, `expo-local-authentication`, `expo-notifications`.
- **Backend Stack**: Node.js LTS, Express.js (v5), TypeScript strict mode, Prisma ORM, PostgreSQL 16 (Docker), Pino, Helmet, CORS, `express-rate-limit`, Zod, Swagger/OpenAPI.
- **Voice NLP Engine**: Custom TypeScript rule-based parser with confirmation workflow for data-changing actions.

---

## 3. Pending Client Approvals

| Item                                  | Decision Needed                                                                       | Target Phase     |
| ------------------------------------- | ------------------------------------------------------------------------------------- | ---------------- |
| Authentication Model                  | Anonymous local-first vs. user accounts (Apple Sign-In / email / JWT)                 | Before Phase 4/5 |
| Cloud Sync & Conflicts                | Offline-first sync rules and conflict-resolution policy                               | Before Phase 5   |
| Speech Recognition Provider           | Apple Speech Framework vs. Google Cloud STT vs. Whisper (after iPhone device testing) | Phase 2          |
| Final Visual Design System            | Approved brand colors, typography, and screen mockups                                 | Phase 3          |
| Reminder Date/Time Picker UX          | Exact date/time controls for Reminder creation/editing                                | Phase 3          |
| Official App Identity & Apple Account | Production Bundle ID, app name, and client-owned Apple Developer credentials          | Before Phase 8   |
