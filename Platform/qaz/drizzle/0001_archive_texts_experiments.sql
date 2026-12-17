ALTER TABLE "experiments" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "texts" ADD COLUMN "archived_at" timestamp with time zone;