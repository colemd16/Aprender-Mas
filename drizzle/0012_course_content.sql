-- Content belongs to a course; verbs and tenses to a language. Everything so far is the
-- Spanish course for English speakers ('es_for_en'), in Spanish ('es'). Each column is
-- added with that as a default to fill the existing rows, then the default is dropped
-- so new content must say which course it's for. (Sessions keep theirs for now: the
-- app deployed before courses existed doesn't set one.)
ALTER TABLE "concepts" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "concepts" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "error_types" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "error_types" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "exercises" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "levels" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "levels" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "skills" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "steps" ADD COLUMN "course_id" text NOT NULL DEFAULT 'es_for_en';--> statement-breakpoint
ALTER TABLE "steps" ALTER COLUMN "course_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "tenses" ADD COLUMN "language" text NOT NULL DEFAULT 'es';--> statement-breakpoint
ALTER TABLE "tenses" ALTER COLUMN "language" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "verbs" ADD COLUMN "language" text NOT NULL DEFAULT 'es';--> statement-breakpoint
ALTER TABLE "verbs" ALTER COLUMN "language" DROP DEFAULT;--> statement-breakpoint
-- Level numbers count within a course: the key becomes (course, number).
ALTER TABLE "steps" DROP CONSTRAINT "steps_level_id_position_unique";--> statement-breakpoint
ALTER TABLE "steps" DROP CONSTRAINT "steps_level_id_levels_id_fk";--> statement-breakpoint
ALTER TABLE "levels" DROP CONSTRAINT "levels_pkey";--> statement-breakpoint
ALTER TABLE "levels" ADD CONSTRAINT "levels_course_id_id_pk" PRIMARY KEY("course_id","id");--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_level_fk" FOREIGN KEY ("course_id","level_id") REFERENCES "public"."levels"("course_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_course_id_level_id_position_unique" UNIQUE("course_id","level_id","position");--> statement-breakpoint
CREATE INDEX "steps_by_course" ON "steps" USING btree ("course_id");
