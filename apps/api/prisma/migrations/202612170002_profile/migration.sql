-- CreateEnum
CREATE TYPE "TodoFilter" AS ENUM ('all', 'pending', 'completed');

-- CreateEnum
CREATE TYPE "TaskSort" AS ENUM ('newest', 'priority', 'title');

-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "defaultFilter" "TodoFilter" NOT NULL DEFAULT 'all',
ADD COLUMN     "defaultPriority" "Priority" NOT NULL DEFAULT 'normal',
ADD COLUMN     "displayName" VARCHAR(100),
ADD COLUMN     "email" VARCHAR(254),
ADD COLUMN     "taskSort" "TaskSort" NOT NULL DEFAULT 'newest',
ALTER COLUMN "notificationsEnabled" SET DEFAULT true;

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_ownerId_key" ON "user_preferences"("ownerId");
