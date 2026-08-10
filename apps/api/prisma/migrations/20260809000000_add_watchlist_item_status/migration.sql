-- CreateEnum
CREATE TYPE "WatchItemStatus" AS ENUM ('WANT_TO_WATCH', 'WATCHED');

-- AlterTable
ALTER TABLE "WatchlistItem" ADD COLUMN "status" "WatchItemStatus" NOT NULL DEFAULT 'WANT_TO_WATCH';
