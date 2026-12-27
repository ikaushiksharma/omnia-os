-- People invited to the same meeting share its Google event id, so it is only unique per user.
DROP INDEX "calendar_event_googleEventId_key";
DROP INDEX "calendar_event_userId_idx";
CREATE UNIQUE INDEX "calendar_event_userId_googleEventId_key" ON "calendar_event"("userId", "googleEventId");
