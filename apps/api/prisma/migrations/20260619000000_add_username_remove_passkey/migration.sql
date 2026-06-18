-- Add username column to user table
ALTER TABLE "user" ADD COLUMN "username" TEXT;

-- Create unique index for username
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");

-- Drop passkey table (passkey auth removed)
DROP TABLE IF EXISTS "passkey";
