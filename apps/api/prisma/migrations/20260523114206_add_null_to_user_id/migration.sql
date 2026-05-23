/*
  Warnings:

  - A unique constraint covering the columns `[userId,tmdbId,mediaType]` on the table `WatchlistItem` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "WatchlistItem_tmdbId_mediaType_key";

-- AlterTable
ALTER TABLE "Note" ADD COLUMN     "userId" TEXT NOT NULL DEFAULT 'null';

-- AlterTable
ALTER TABLE "WatchlistItem" ADD COLUMN     "userId" TEXT NOT NULL DEFAULT 'null';

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_userId_tmdbId_mediaType_key" ON "WatchlistItem"("userId", "tmdbId", "mediaType");
