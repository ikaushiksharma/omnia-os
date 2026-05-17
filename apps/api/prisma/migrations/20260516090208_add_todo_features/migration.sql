-- AlterTable
ALTER TABLE "task" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "isImportant" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isRecurring" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isUrgent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "myDayDate" TIMESTAMP(3),
ADD COLUMN     "recurrenceParentId" TEXT,
ADD COLUMN     "recurrenceRule" JSONB;

-- CreateIndex
CREATE INDEX "task_userId_myDayDate_idx" ON "task"("userId", "myDayDate");

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_recurrenceParentId_fkey" FOREIGN KEY ("recurrenceParentId") REFERENCES "task"("id") ON DELETE SET NULL ON UPDATE CASCADE;
