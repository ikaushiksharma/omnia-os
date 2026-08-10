-- Status belongs to the title, not to the list it sits in. Rows created before
-- the status was inherited on add kept the WANT_TO_WATCH column default even
-- when the same title was already marked WATCHED in another of the user's
-- lists, which made watched titles read as want-to-watch. Bring those rows in
-- line so every list agrees on a title's status.
UPDATE "WatchlistItem" AS wi
SET "status" = 'WATCHED'
WHERE wi."status" <> 'WATCHED'
  AND EXISTS (
    SELECT 1
    FROM "WatchlistItem" AS other
    WHERE other."userId" = wi."userId"
      AND other."tmdbId" = wi."tmdbId"
      AND other."mediaType" = wi."mediaType"
      AND other."status" = 'WATCHED'
  );
