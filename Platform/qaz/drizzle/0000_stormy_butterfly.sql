CREATE TABLE "annotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"text_version_id" uuid NOT NULL,
	"start_offset" integer NOT NULL,
	"end_offset" integer NOT NULL,
	"quote" text NOT NULL,
	"device_type" text NOT NULL,
	"explanation_kk" text NOT NULL,
	"explanation_ru" text NOT NULL,
	"is_disputed" boolean DEFAULT false NOT NULL,
	"dispute_note_kk" text,
	"dispute_note_ru" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"text_id" uuid NOT NULL,
	"text_version_id" uuid NOT NULL,
	"genre" text NOT NULL,
	"exercise_type" text NOT NULL,
	"prompt_kk" text NOT NULL,
	"prompt_ru" text NOT NULL,
	"target_annotation_id" uuid,
	"options_json" jsonb,
	"model_answer_kk" text,
	"model_answer_ru" text,
	"explanation_kk" text NOT NULL,
	"explanation_ru" text NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experiment_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"session_token" text NOT NULL,
	"block_index" integer NOT NULL,
	"consented_at" timestamp with time zone,
	"exited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experiment_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"expressiveness_score" integer NOT NULL,
	"clarity_score" integer NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiment_responses_assignment_id_unique" UNIQUE("assignment_id")
);
--> statement-breakpoint
CREATE TABLE "experiment_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experiment_id" uuid NOT NULL,
	"round_number" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"invite_token" text,
	"change_summary_kk" text,
	"change_summary_ru" text,
	"instruction_kk" text NOT NULL,
	"instruction_ru" text NOT NULL,
	"scale_expressiveness_low_kk" text DEFAULT 'Бейтарап / әлсіз' NOT NULL,
	"scale_expressiveness_high_kk" text DEFAULT 'Өте мәнерлі' NOT NULL,
	"scale_expressiveness_low_ru" text DEFAULT 'Нейтрально / слабо' NOT NULL,
	"scale_expressiveness_high_ru" text DEFAULT 'Очень выразительно' NOT NULL,
	"scale_clarity_low_kk" text DEFAULT 'Түсіну қиын' NOT NULL,
	"scale_clarity_high_kk" text DEFAULT 'Өте түсінікті' NOT NULL,
	"scale_clarity_low_ru" text DEFAULT 'Трудно понять' NOT NULL,
	"scale_clarity_high_ru" text DEFAULT 'Очень понятно' NOT NULL,
	"assignment_algorithm" text DEFAULT 'block_of_4' NOT NULL,
	"published_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiment_rounds_invite_token_unique" UNIQUE("invite_token")
);
--> statement-breakpoint
CREATE TABLE "experiment_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"code" text NOT NULL,
	"has_metaphor" boolean NOT NULL,
	"has_repetition" boolean NOT NULL,
	"stimulus_kk" text NOT NULL,
	"editorial_note_kk" text,
	"editorial_note_ru" text
);
--> statement-breakpoint
CREATE TABLE "experiments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title_kk" text NOT NULL,
	"title_ru" text NOT NULL,
	"hypothesis_kk" text NOT NULL,
	"hypothesis_ru" text NOT NULL,
	"genre" text NOT NULL,
	"audience_kk" text NOT NULL,
	"audience_ru" text NOT NULL,
	"question_kk" text NOT NULL,
	"question_ru" text NOT NULL,
	"criteria_kk" text NOT NULL,
	"criteria_ru" text NOT NULL,
	"source_text_version_id" uuid,
	"owner_id" uuid NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiments_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lab_scenarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"text_id" uuid,
	"title_kk" text NOT NULL,
	"title_ru" text NOT NULL,
	"context_note_kk" text NOT NULL,
	"context_note_ru" text NOT NULL,
	"genre" text NOT NULL,
	"variant_00_kk" text NOT NULL,
	"variant_10_kk" text NOT NULL,
	"variant_01_kk" text NOT NULL,
	"variant_11_kk" text NOT NULL,
	"diff_notes_json" jsonb NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "lab_scenarios_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "methodology_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"operationalization_kk" text NOT NULL,
	"operationalization_ru" text NOT NULL,
	"hypotheses_kk" text NOT NULL,
	"hypotheses_ru" text NOT NULL,
	"interpretation_limits_kk" text NOT NULL,
	"interpretation_limits_ru" text NOT NULL,
	"updated_by_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "methodology_notes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "text_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"text_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"title_kk" text NOT NULL,
	"title_ru" text,
	"summary_kk" text NOT NULL,
	"summary_ru" text NOT NULL,
	"body_kk" text NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "texts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"genre" text NOT NULL,
	"theme_key" text,
	"is_learning_example" boolean DEFAULT true NOT NULL,
	"source_title" text NOT NULL,
	"source_author" text,
	"source_basis" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"review_status" text DEFAULT 'draft' NOT NULL,
	"current_version_id" uuid,
	"author_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "texts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"display_name" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "annotations" ADD CONSTRAINT "annotations_text_version_id_text_versions_id_fk" FOREIGN KEY ("text_version_id") REFERENCES "public"."text_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_text_id_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."texts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_text_version_id_text_versions_id_fk" FOREIGN KEY ("text_version_id") REFERENCES "public"."text_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_target_annotation_id_annotations_id_fk" FOREIGN KEY ("target_annotation_id") REFERENCES "public"."annotations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_assignments" ADD CONSTRAINT "experiment_assignments_round_id_experiment_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."experiment_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_assignments" ADD CONSTRAINT "experiment_assignments_variant_id_experiment_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."experiment_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_responses" ADD CONSTRAINT "experiment_responses_round_id_experiment_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."experiment_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_responses" ADD CONSTRAINT "experiment_responses_variant_id_experiment_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."experiment_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_responses" ADD CONSTRAINT "experiment_responses_assignment_id_experiment_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."experiment_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_rounds" ADD CONSTRAINT "experiment_rounds_experiment_id_experiments_id_fk" FOREIGN KEY ("experiment_id") REFERENCES "public"."experiments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_round_id_experiment_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."experiment_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_source_text_version_id_text_versions_id_fk" FOREIGN KEY ("source_text_version_id") REFERENCES "public"."text_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_scenarios" ADD CONSTRAINT "lab_scenarios_text_id_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."texts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "methodology_notes" ADD CONSTRAINT "methodology_notes_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "text_versions" ADD CONSTRAINT "text_versions_text_id_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."texts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "text_versions" ADD CONSTRAINT "text_versions_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "texts" ADD CONSTRAINT "texts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "experiment_assignments_round_session_idx" ON "experiment_assignments" USING btree ("round_id","session_token");--> statement-breakpoint
CREATE UNIQUE INDEX "experiment_rounds_exp_num_idx" ON "experiment_rounds" USING btree ("experiment_id","round_number");--> statement-breakpoint
CREATE UNIQUE INDEX "experiment_variants_round_code_idx" ON "experiment_variants" USING btree ("round_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "text_versions_text_ver_idx" ON "text_versions" USING btree ("text_id","version_number");