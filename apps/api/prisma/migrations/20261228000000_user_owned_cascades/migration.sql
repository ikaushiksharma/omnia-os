-- These tables stored a user id without a foreign key, so deleting a user left their rows behind.
-- Rows whose user is already gone would block the constraints. Deleting a project also deletes its
-- columns and tasks.
DELETE FROM "email_cache" e WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u."id" = e."userId");
DELETE FROM "project" p WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u."id" = p."userId");
DELETE FROM "task" t WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u."id" = t."userId");

ALTER TABLE "email_cache" ADD CONSTRAINT "email_cache_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "project" ADD CONSTRAINT "project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "task" ADD CONSTRAINT "task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
