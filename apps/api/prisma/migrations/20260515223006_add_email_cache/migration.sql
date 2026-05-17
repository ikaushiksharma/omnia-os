-- CreateTable
CREATE TABLE "email_cache" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "fromEmail" TEXT NOT NULL,
    "fromName" TEXT,
    "toEmail" TEXT,
    "snippet" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isStarred" BOOLEAN NOT NULL DEFAULT false,
    "labels" TEXT[],
    "urgency" TEXT,
    "aiCategory" TEXT,
    "aiReason" TEXT,
    "cachedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_cache_messageId_key" ON "email_cache"("messageId");

-- CreateIndex
CREATE INDEX "email_cache_userId_idx" ON "email_cache"("userId");

-- CreateIndex
CREATE INDEX "email_cache_userId_threadId_idx" ON "email_cache"("userId", "threadId");

-- CreateIndex
CREATE INDEX "email_cache_userId_date_idx" ON "email_cache"("userId", "date" DESC);
