-- The day each was last sent, so a late or repeated hourly run sends it exactly once.
ALTER TABLE "user" ADD COLUMN "lastBriefingOn" TEXT, ADD COLUMN "lastDigestOn" TEXT;
