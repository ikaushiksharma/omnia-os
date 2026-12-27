-- The hidden inbox was found by its name, which then leaked into the UI. Flag it instead.
ALTER TABLE "project" ADD COLUMN "isInbox" BOOLEAN NOT NULL DEFAULT false;
UPDATE "project" SET "isInbox" = true, "name" = 'Personal' WHERE "name" = '__inbox__';
