-- A focus session is now saved once, when it ends. "completed" replaces the old rule of thumb
-- (25 minutes or more), because lengths are the user's choice.
ALTER TABLE "focus_session"
  ADD COLUMN "completed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "habitId" TEXT;
UPDATE "focus_session" SET "completed" = true WHERE "durationSeconds" >= 1500;
