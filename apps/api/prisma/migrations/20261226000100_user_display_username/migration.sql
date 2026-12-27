-- Better Auth 1.7 refuses to start a sign-in without this column.
ALTER TABLE "user" ADD COLUMN "displayUsername" TEXT;
