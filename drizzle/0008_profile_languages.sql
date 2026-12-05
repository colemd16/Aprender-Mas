ALTER TABLE "profiles" ADD COLUMN "native_language" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "languages" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "active_language" text;--> statement-breakpoint
-- Everyone who has practiced so far was an English speaker learning Spanish (the only
-- course there was). Anyone else picks their languages on their next visit.
UPDATE "profiles" SET "native_language" = 'en', "languages" = '{es}', "active_language" = 'es'
WHERE "id" IN (SELECT "user_id" FROM "sessions" UNION SELECT "user_id" FROM "verb_progress");
