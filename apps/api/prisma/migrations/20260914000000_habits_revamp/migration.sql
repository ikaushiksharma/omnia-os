-- Habit tracker revamp.
-- Pre-launch: existing habit data is discarded rather than migrated (the old rows mixed
-- 'failed' for un-checks, in-progress numeric values and notes, and cannot be mapped faithfully).
TRUNCATE TABLE "habit_log", "notification_settings", "habit" CASCADE;

-- An endpoint belongs to one browser; keep only its newest row before making it unique.
DELETE FROM "push_subscription" a
USING "push_subscription" b
WHERE a."endpoint" = b."endpoint" AND a."updatedAt" < b."updatedAt";

-- CreateEnum
CREATE TYPE "HabitType" AS ENUM ('boolean', 'numeric');

-- CreateEnum
CREATE TYPE "HabitFrequency" AS ENUM ('daily', 'specific_days', 'times_per_week');

-- CreateEnum
CREATE TYPE "HabitTimeOfDay" AS ENUM ('morning', 'afternoon', 'evening', 'anytime');

-- CreateEnum
CREATE TYPE "HabitLogStatus" AS ENUM ('completed', 'partial', 'skipped', 'missed');

-- DropIndex
DROP INDEX "habit_userId_idx";

-- DropIndex
DROP INDEX "habit_log_habitId_idx";

-- DropIndex
DROP INDEX "habit_log_userId_idx";

-- DropIndex
DROP INDEX "notification_settings_userId_idx";

-- AlterTable
ALTER TABLE "habit" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "color" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "icon" TEXT,
ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "presetKey" TEXT,
ADD COLUMN     "startDate" TEXT NOT NULL,
ADD COLUMN     "stepValue" DOUBLE PRECISION,
ADD COLUMN     "unit" TEXT,
DROP COLUMN "type",
ADD COLUMN     "type" "HabitType" NOT NULL,
DROP COLUMN "frequencyType",
ADD COLUMN     "frequencyType" "HabitFrequency" NOT NULL,
ALTER COLUMN "frequencyValues" DROP NOT NULL,
DROP COLUMN "timeOfDay",
ADD COLUMN     "timeOfDay" "HabitTimeOfDay" NOT NULL DEFAULT 'anytime';

-- AlterTable
ALTER TABLE "habit_log" DROP COLUMN "status",
ADD COLUMN     "status" "HabitLogStatus" NOT NULL;

-- AlterTable
ALTER TABLE "notification_settings" ADD COLUMN     "lastSentOn" TEXT;

-- CreateTable
CREATE TABLE "habit_insight" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStart" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "habit_insight_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "habit_insight_userId_weekStart_key" ON "habit_insight"("userId", "weekStart");

-- CreateIndex
CREATE INDEX "habit_userId_archivedAt_position_idx" ON "habit"("userId", "archivedAt", "position");

-- CreateIndex
CREATE INDEX "habit_log_userId_date_idx" ON "habit_log"("userId", "date");

-- CreateIndex
CREATE INDEX "notification_settings_isEnabled_reminderTime_idx" ON "notification_settings"("isEnabled", "reminderTime");

-- CreateIndex
CREATE UNIQUE INDEX "notification_settings_userId_habitId_key" ON "notification_settings"("userId", "habitId");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscription_endpoint_key" ON "push_subscription"("endpoint");

-- AddForeignKey
ALTER TABLE "habit_insight" ADD CONSTRAINT "habit_insight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Postgres treats NULLs as distinct in unique indexes, so the (userId, habitId) key above does
-- not stop two daily-summary rows (habitId IS NULL) for one user. This partial index does.
CREATE UNIQUE INDEX "notification_settings_userId_summary_key"
  ON "notification_settings"("userId") WHERE "habitId" IS NULL;

-- Log dates are wall-clock day keys; reject anything else at the database.
ALTER TABLE "habit_log"
  ADD CONSTRAINT "habit_log_date_format_check" CHECK ("date" ~ '^\d{4}-\d{2}-\d{2}$');
ALTER TABLE "habit"
  ADD CONSTRAINT "habit_startDate_format_check" CHECK ("startDate" ~ '^\d{4}-\d{2}-\d{2}$');
