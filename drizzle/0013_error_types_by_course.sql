-- Error type ids repeat across courses (each course has its own "wrong_tense", named in
-- its learners' language), so an error type is keyed by (course, id), and each recorded
-- mistake says which course's catalog it's from. Every mistake so far is from the
-- Spanish course, which the new column's default fills in. (The default stays: the app
-- deployed before courses existed doesn't set it.)
ALTER TABLE "attempt_errors" DROP CONSTRAINT "attempt_errors_error_type_id_error_types_id_fk";--> statement-breakpoint
ALTER TABLE "error_types" DROP CONSTRAINT "error_types_pkey";--> statement-breakpoint
ALTER TABLE "error_types" ADD CONSTRAINT "error_types_course_id_id_pk" PRIMARY KEY("course_id","id");--> statement-breakpoint
ALTER TABLE "attempt_errors" ADD COLUMN "course_id" text DEFAULT 'es_for_en' NOT NULL;--> statement-breakpoint
ALTER TABLE "attempt_errors" ADD CONSTRAINT "attempt_errors_error_type_fk" FOREIGN KEY ("course_id","error_type_id") REFERENCES "public"."error_types"("course_id","id") ON DELETE no action ON UPDATE no action;
