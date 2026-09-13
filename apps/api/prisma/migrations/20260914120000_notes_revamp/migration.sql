-- Notes revamp.
-- Pre-launch: the old "Note" table (no user FK, no index, PascalCase name) is replaced rather than
-- migrated; links pointed at its ids, so they go too.
TRUNCATE TABLE "note_link";

-- DropForeignKey
ALTER TABLE "note_link" DROP CONSTRAINT "note_link_sourceNoteId_fkey";

-- DropForeignKey
ALTER TABLE "note_link" DROP CONSTRAINT "note_link_targetNoteId_fkey";

-- DropTable
DROP TABLE "Note";

-- CreateTable
CREATE TABLE "note_folder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "note_folder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "note" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "folderId" TEXT,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "plainText" TEXT NOT NULL DEFAULT '',
    "excerpt" TEXT NOT NULL DEFAULT '',
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "dailyDate" TEXT,
    "templateKey" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "searchVector" tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('english', coalesce("plainText", '')), 'B')
    ) STORED,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "note_version" (
    "id" TEXT NOT NULL,
    "noteId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_version_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "note_folder_userId_parentId_position_idx" ON "note_folder"("userId", "parentId", "position");

-- CreateIndex
CREATE INDEX "note_userId_deletedAt_archivedAt_updatedAt_idx" ON "note"("userId", "deletedAt", "archivedAt", "updatedAt" DESC);

-- CreateIndex
CREATE INDEX "note_userId_folderId_idx" ON "note"("userId", "folderId");

-- CreateIndex
CREATE INDEX "note_tags_idx" ON "note" USING GIN ("tags");

-- CreateIndex
CREATE INDEX "note_searchVector_idx" ON "note" USING GIN ("searchVector");

-- CreateIndex
CREATE UNIQUE INDEX "note_userId_dailyDate_key" ON "note"("userId", "dailyDate");

-- CreateIndex
CREATE INDEX "note_version_noteId_createdAt_idx" ON "note_version"("noteId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "note_version_noteId_version_key" ON "note_version"("noteId", "version");

-- AddForeignKey
ALTER TABLE "note_folder" ADD CONSTRAINT "note_folder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_folder" ADD CONSTRAINT "note_folder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "note_folder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note" ADD CONSTRAINT "note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note" ADD CONSTRAINT "note_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "note_folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_version" ADD CONSTRAINT "note_version_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_link" ADD CONSTRAINT "note_link_sourceNoteId_fkey" FOREIGN KEY ("sourceNoteId") REFERENCES "note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_link" ADD CONSTRAINT "note_link_targetNoteId_fkey" FOREIGN KEY ("targetNoteId") REFERENCES "note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

