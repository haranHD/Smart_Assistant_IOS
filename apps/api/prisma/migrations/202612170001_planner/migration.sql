-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LanguageCode" AS ENUM ('en', 'ta');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('pending', 'completed');

-- CreateEnum
CREATE TYPE "RecurrenceFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ReminderTargetType" AS ENUM ('STANDALONE', 'TASK', 'RECURRING_TASK');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('low', 'normal', 'high');

-- CreateTable
CREATE TABLE "user_preferences" (
    "ownerId" TEXT NOT NULL DEFAULT 'development',
    "theme" TEXT NOT NULL DEFAULT 'light',
    "notificationsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "id" UUID NOT NULL,
    "language" "LanguageCode" NOT NULL DEFAULT 'en',
    "biometric_lock_active" BOOLEAN NOT NULL DEFAULT false,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'UTC',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "description" TEXT,
    "priority" "Priority" NOT NULL DEFAULT 'normal',
    "ownerId" TEXT NOT NULL DEFAULT 'development',
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'pending',
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurring_tasks" (
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "scheduledTime" TEXT,
    "description" TEXT,
    "priority" "Priority" NOT NULL DEFAULT 'normal',
    "ownerId" TEXT NOT NULL DEFAULT 'development',
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "frequency" "RecurrenceFrequency" NOT NULL,
    "interval" INTEGER NOT NULL DEFAULT 1,
    "weekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "month_day" INTEGER,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'UTC',
    "is_paused" BOOLEAN NOT NULL DEFAULT false,
    "next_due_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "recurring_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurring_task_occurrences" (
    "id" UUID NOT NULL,
    "recurring_task_id" UUID NOT NULL,
    "occurrence_key" VARCHAR(64) NOT NULL,
    "scheduled_for" TIMESTAMPTZ(6) NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'pending',
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "recurring_task_occurrences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notes" (
    "ownerId" TEXT NOT NULL DEFAULT 'development',
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "content" TEXT NOT NULL,
    "is_pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reminders" (
    "description" TEXT,
    "timezone" TEXT NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'pending',
    "ownerId" TEXT NOT NULL DEFAULT 'development',
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "target_type" "ReminderTargetType" NOT NULL DEFAULT 'STANDALONE',
    "task_id" UUID,
    "recurring_task_id" UUID,
    "remind_at" TIMESTAMPTZ(6) NOT NULL,
    "is_recurring" BOOLEAN NOT NULL DEFAULT false,
    "cron_or_rule" VARCHAR(128),
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_preferences_ownerId_updated_at_idx" ON "user_preferences"("ownerId", "updated_at");

-- CreateIndex
CREATE INDEX "tasks_ownerId_updated_at_idx" ON "tasks"("ownerId", "updated_at");

-- CreateIndex
CREATE INDEX "tasks_status_created_at_idx" ON "tasks"("status", "created_at");

-- CreateIndex
CREATE INDEX "recurring_tasks_ownerId_updated_at_idx" ON "recurring_tasks"("ownerId", "updated_at");

-- CreateIndex
CREATE INDEX "recurring_tasks_is_paused_frequency_idx" ON "recurring_tasks"("is_paused", "frequency");

-- CreateIndex
CREATE INDEX "recurring_task_occurrences_status_scheduled_for_idx" ON "recurring_task_occurrences"("status", "scheduled_for");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_task_occurrences_recurring_task_id_occurrence_key_key" ON "recurring_task_occurrences"("recurring_task_id", "occurrence_key");

-- CreateIndex
CREATE INDEX "notes_ownerId_updated_at_idx" ON "notes"("ownerId", "updated_at");

-- CreateIndex
CREATE INDEX "notes_is_pinned_updated_at_idx" ON "notes"("is_pinned", "updated_at");

-- CreateIndex
CREATE INDEX "reminders_ownerId_updated_at_idx" ON "reminders"("ownerId", "updated_at");

-- CreateIndex
CREATE INDEX "reminders_is_enabled_remind_at_idx" ON "reminders"("is_enabled", "remind_at");

-- AddForeignKey
ALTER TABLE "recurring_task_occurrences" ADD CONSTRAINT "recurring_task_occurrences_recurring_task_id_fkey" FOREIGN KEY ("recurring_task_id") REFERENCES "recurring_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_recurring_task_id_fkey" FOREIGN KEY ("recurring_task_id") REFERENCES "recurring_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE reminders ADD CONSTRAINT reminder_target CHECK (
 (target_type = 'TASK' AND task_id IS NOT NULL AND recurring_task_id IS NULL) OR
 (target_type = 'RECURRING_TASK' AND recurring_task_id IS NOT NULL AND task_id IS NULL) OR
 (target_type = 'STANDALONE' AND task_id IS NULL AND recurring_task_id IS NULL)
);
