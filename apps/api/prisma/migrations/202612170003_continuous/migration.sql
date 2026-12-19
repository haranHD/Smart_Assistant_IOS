-- AlterTable
ALTER TABLE "recurring_tasks" ADD COLUMN     "continuous" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "deleted_at" TIMESTAMPTZ(6);
