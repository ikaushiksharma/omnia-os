-- "pauses" is a list of { from, to } days that protect the streak; "to" is null while it is open.
ALTER TABLE "habit"
  ADD COLUMN "pauses" JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN "category" TEXT;
