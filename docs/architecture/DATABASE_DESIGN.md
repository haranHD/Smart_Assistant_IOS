# Database Design — Smart Note Assistant

> **Status:** Phase 1 Proposed Baseline Schema (`apps/api/prisma/schema.prisma`)  
> **Note:** User authentication (`users`, `sessions`) and cloud synchronization metadata (`sync_cursor`, `tombstones`) are intentionally excluded until client requirements and conflict-resolution policies are approved.

---

## 1. Proposed Entity-Relationship Diagram

```mermaid
erDiagram
    USER_PREFERENCES {
        uuid id PK
        string language "en | ta"
        boolean biometric_lock_active
        string timezone
        timestamptz created_at
        timestamptz updated_at
    }

    TASKS {
        uuid id PK
        varchar title
        string status "pending | completed"
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    RECURRING_TASKS {
        uuid id PK
        varchar title
        string frequency "DAILY | WEEKLY | MONTHLY | CUSTOM"
        int interval
        int_array weekdays
        int month_day
        string timezone
        boolean is_paused
        timestamptz next_due_at
        timestamptz created_at
        timestamptz updated_at
    }

    RECURRING_TASK_OCCURRENCES {
        uuid id PK
        uuid recurring_task_id FK
        varchar occurrence_key "Unique per recurrence schedule slot"
        timestamptz scheduled_for
        string status "pending | completed"
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    NOTES {
        uuid id PK
        varchar title
        text content
        boolean is_pinned
        timestamptz created_at
        timestamptz updated_at
    }

    REMINDERS {
        uuid id PK
        varchar title
        string target_type "STANDALONE | TASK | RECURRING_TASK"
        uuid task_id FK
        uuid recurring_task_id FK
        timestamptz remind_at
        boolean is_recurring
        varchar cron_or_rule
        boolean is_enabled
        timestamptz created_at
        timestamptz updated_at
    }

    RECURRING_TASKS ||--o{ RECURRING_TASK_OCCURRENCES : "generates"
    TASKS ||--o{ REMINDERS : "linked_to"
    RECURRING_TASKS ||--o{ REMINDERS : "linked_to"
```

---

## 2. Key Design Guarantees

1. **UUID Primary Keys**: Every entity uses `@db.Uuid` primary keys to support future offline generation and safe multi-device reconciliation if cloud sync is approved.
2. **Separation of Recurrence Definition vs. Occurrence**:
   - `recurring_tasks` stores the schedule rule (`DAILY`, `WEEKLY`, `MONTHLY`, `CUSTOM`, `weekdays`, `timezone`, `is_paused`).
   - `recurring_task_occurrences` tracks individual completion instances.
   - A composite unique constraint `@@unique([recurringTaskId, occurrenceKey])` prevents duplicate occurrences from ever being created.
3. **Unified To-Do Presentation**:
   - The To-Do screen will combine `tasks` and active `recurring_task_occurrences` in the presentation/service layer without duplicating rows into `tasks` and without exposing dates on the To-Do UI.
4. **Tamil & English Unicode Preservation**:
   - PostgreSQL is initialized with `UTF8` encoding (`--encoding=UTF8 --locale=C.UTF-8`), and Expo SQLite uses UTF-8 text storage by default.
