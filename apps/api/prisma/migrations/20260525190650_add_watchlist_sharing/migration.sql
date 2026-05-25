-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateTable watchlist (must exist before WatchlistItem FK)
CREATE TABLE "watchlist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'My Watchlist',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watchlist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "watchlist_userId_idx" ON "watchlist"("userId");

-- AddForeignKey watchlist -> user
ALTER TABLE "watchlist" ADD CONSTRAINT "watchlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add watchlistId as nullable first to allow data migration
ALTER TABLE "WatchlistItem" ADD COLUMN "watchlistId" TEXT;

-- Create one default watchlist per user that has existing WatchlistItems
INSERT INTO "watchlist" ("id", "userId", "name", "updatedAt")
SELECT gen_random_uuid()::text, "userId", 'My Watchlist', NOW()
FROM (SELECT DISTINCT "userId" FROM "WatchlistItem") AS distinct_users;

-- Point every existing WatchlistItem to its owner's new default watchlist
UPDATE "WatchlistItem" wi
SET "watchlistId" = w."id"
FROM "watchlist" w
WHERE w."userId" = wi."userId";

-- Now make watchlistId NOT NULL
ALTER TABLE "WatchlistItem" ALTER COLUMN "watchlistId" SET NOT NULL;

-- DropIndex old unique constraint
DROP INDEX "WatchlistItem_userId_tmdbId_mediaType_key";

-- CreateIndex new unique constraint
CREATE UNIQUE INDEX "WatchlistItem_watchlistId_tmdbId_mediaType_key" ON "WatchlistItem"("watchlistId", "tmdbId", "mediaType");

-- CreateIndex for watchlistId lookups
CREATE INDEX "WatchlistItem_watchlistId_idx" ON "WatchlistItem"("watchlistId");

-- AddForeignKey WatchlistItem -> watchlist
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "watchlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable watchlist_invitation
CREATE TABLE "watchlist_invitation" (
    "id" TEXT NOT NULL,
    "watchlistId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watchlist_invitation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "watchlist_invitation_watchlistId_receiverId_key" ON "watchlist_invitation"("watchlistId", "receiverId");

-- CreateIndex
CREATE INDEX "watchlist_invitation_receiverId_idx" ON "watchlist_invitation"("receiverId");

-- CreateIndex
CREATE INDEX "watchlist_invitation_watchlistId_idx" ON "watchlist_invitation"("watchlistId");

-- AddForeignKey watchlist_invitation -> watchlist
ALTER TABLE "watchlist_invitation" ADD CONSTRAINT "watchlist_invitation_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "watchlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey watchlist_invitation -> sender (user)
ALTER TABLE "watchlist_invitation" ADD CONSTRAINT "watchlist_invitation_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey watchlist_invitation -> receiver (user)
ALTER TABLE "watchlist_invitation" ADD CONSTRAINT "watchlist_invitation_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
