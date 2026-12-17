import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type UserRole = "teacher" | "researcher" | "admin";
export type Genre = "artistic" | "publicistic" | "educational";
export type DeviceType = "metaphor" | "epithet" | "repetition" | "rhetorical_question";
export type PublishStatus = "draft" | "published";
export type ReviewStatus = "draft" | "in_review" | "verified";
export type ExerciseType =
  | "find_fragment"
  | "identify_function"
  | "choose_edition"
  | "open_response";
export type RoundStatus = "draft" | "published" | "closed";
export type VariantCode = "00" | "10" | "01" | "11";

export interface ExerciseOption {
  id: string;
  labelKk: string;
  labelRu: string;
  isCorrect: boolean;
  feedbackKk: string;
  feedbackRu: string;
}

export interface LabDiffNote {
  summaryKk: string;
  summaryRu: string;
  changesKk: string[];
  changesRu: string[];
}

export interface LabDiffNotesMap {
  "00": LabDiffNote;
  "10": LabDiffNote;
  "01": LabDiffNote;
  "11": LabDiffNote;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  role: text("role").$type<UserRole>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const texts = pgTable("texts", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  genre: text("genre").$type<Genre>().notNull(),
  themeKey: text("theme_key"),
  isLearningExample: boolean("is_learning_example").default(true).notNull(),
  sourceTitle: text("source_title").notNull(),
  sourceAuthor: text("source_author"),
  sourceBasis: text("source_basis"),
  status: text("status").$type<PublishStatus>().default("draft").notNull(),
  reviewStatus: text("review_status").$type<ReviewStatus>().default("draft").notNull(),
  currentVersionId: uuid("current_version_id"),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const textVersions = pgTable(
  "text_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    textId: uuid("text_id")
      .notNull()
      .references(() => texts.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    titleKk: text("title_kk").notNull(),
    titleRu: text("title_ru"),
    summaryKk: text("summary_kk").notNull(),
    summaryRu: text("summary_ru").notNull(),
    bodyKk: text("body_kk").notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("text_versions_text_ver_idx").on(table.textId, table.versionNumber)]
);

export const annotations = pgTable("annotations", {
  id: uuid("id").defaultRandom().primaryKey(),
  textVersionId: uuid("text_version_id")
    .notNull()
    .references(() => textVersions.id, { onDelete: "cascade" }),
  startOffset: integer("start_offset").notNull(),
  endOffset: integer("end_offset").notNull(),
  quote: text("quote").notNull(),
  deviceType: text("device_type").$type<DeviceType>().notNull(),
  explanationKk: text("explanation_kk").notNull(),
  explanationRu: text("explanation_ru").notNull(),
  isDisputed: boolean("is_disputed").default(false).notNull(),
  disputeNoteKk: text("dispute_note_kk"),
  disputeNoteRu: text("dispute_note_ru"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const exercises = pgTable("exercises", {
  id: uuid("id").defaultRandom().primaryKey(),
  textId: uuid("text_id")
    .notNull()
    .references(() => texts.id, { onDelete: "cascade" }),
  textVersionId: uuid("text_version_id")
    .notNull()
    .references(() => textVersions.id, { onDelete: "cascade" }),
  genre: text("genre").$type<Genre>().notNull(),
  exerciseType: text("exercise_type").$type<ExerciseType>().notNull(),
  promptKk: text("prompt_kk").notNull(),
  promptRu: text("prompt_ru").notNull(),
  targetAnnotationId: uuid("target_annotation_id").references(() => annotations.id, {
    onDelete: "set null",
  }),
  optionsJson: jsonb("options_json").$type<ExerciseOption[] | null>(),
  modelAnswerKk: text("model_answer_kk"),
  modelAnswerRu: text("model_answer_ru"),
  explanationKk: text("explanation_kk").notNull(),
  explanationRu: text("explanation_ru").notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const labScenarios = pgTable("lab_scenarios", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  textId: uuid("text_id").references(() => texts.id, { onDelete: "set null" }),
  titleKk: text("title_kk").notNull(),
  titleRu: text("title_ru").notNull(),
  contextNoteKk: text("context_note_kk").notNull(),
  contextNoteRu: text("context_note_ru").notNull(),
  genre: text("genre").$type<Genre>().notNull(),
  variant00Kk: text("variant_00_kk").notNull(),
  variant10Kk: text("variant_10_kk").notNull(),
  variant01Kk: text("variant_01_kk").notNull(),
  variant11Kk: text("variant_11_kk").notNull(),
  diffNotesJson: jsonb("diff_notes_json").$type<LabDiffNotesMap>().notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const experiments = pgTable("experiments", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  titleKk: text("title_kk").notNull(),
  titleRu: text("title_ru").notNull(),
  hypothesisKk: text("hypothesis_kk").notNull(),
  hypothesisRu: text("hypothesis_ru").notNull(),
  genre: text("genre").$type<Genre>().notNull(),
  audienceKk: text("audience_kk").notNull(),
  audienceRu: text("audience_ru").notNull(),
  questionKk: text("question_kk").notNull(),
  questionRu: text("question_ru").notNull(),
  criteriaKk: text("criteria_kk").notNull(),
  criteriaRu: text("criteria_ru").notNull(),
  sourceTextVersionId: uuid("source_text_version_id").references(() => textVersions.id, {
    onDelete: "set null",
  }),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  isDemo: boolean("is_demo").default(false).notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const experimentRounds = pgTable(
  "experiment_rounds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    experimentId: uuid("experiment_id")
      .notNull()
      .references(() => experiments.id, { onDelete: "cascade" }),
    roundNumber: integer("round_number").notNull(),
    status: text("status").$type<RoundStatus>().default("draft").notNull(),
    isDemo: boolean("is_demo").default(false).notNull(),
    inviteToken: text("invite_token").unique(),
    changeSummaryKk: text("change_summary_kk"),
    changeSummaryRu: text("change_summary_ru"),
    instructionKk: text("instruction_kk").notNull(),
    instructionRu: text("instruction_ru").notNull(),
    scaleExpressivenessLowKk: text("scale_expressiveness_low_kk")
      .default("Бейтарап / әлсіз")
      .notNull(),
    scaleExpressivenessHighKk: text("scale_expressiveness_high_kk")
      .default("Өте мәнерлі")
      .notNull(),
    scaleExpressivenessLowRu: text("scale_expressiveness_low_ru")
      .default("Нейтрально / слабо")
      .notNull(),
    scaleExpressivenessHighRu: text("scale_expressiveness_high_ru")
      .default("Очень выразительно")
      .notNull(),
    scaleClarityLowKk: text("scale_clarity_low_kk").default("Түсіну қиын").notNull(),
    scaleClarityHighKk: text("scale_clarity_high_kk").default("Өте түсінікті").notNull(),
    scaleClarityLowRu: text("scale_clarity_low_ru").default("Трудно понять").notNull(),
    scaleClarityHighRu: text("scale_clarity_high_ru").default("Очень понятно").notNull(),
    assignmentAlgorithm: text("assignment_algorithm").default("block_of_4").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("experiment_rounds_exp_num_idx").on(table.experimentId, table.roundNumber)]
);

export const experimentVariants = pgTable(
  "experiment_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roundId: uuid("round_id")
      .notNull()
      .references(() => experimentRounds.id, { onDelete: "cascade" }),
    code: text("code").$type<VariantCode>().notNull(),
    hasMetaphor: boolean("has_metaphor").notNull(),
    hasRepetition: boolean("has_repetition").notNull(),
    stimulusKk: text("stimulus_kk").notNull(),
    editorialNoteKk: text("editorial_note_kk"),
    editorialNoteRu: text("editorial_note_ru"),
  },
  (table) => [uniqueIndex("experiment_variants_round_code_idx").on(table.roundId, table.code)]
);

export const experimentAssignments = pgTable(
  "experiment_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roundId: uuid("round_id")
      .notNull()
      .references(() => experimentRounds.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => experimentVariants.id, { onDelete: "cascade" }),
    sessionToken: text("session_token").notNull(),
    blockIndex: integer("block_index").notNull(),
    consentedAt: timestamp("consented_at", { withTimezone: true }),
    exitedAt: timestamp("exited_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("experiment_assignments_round_session_idx").on(table.roundId, table.sessionToken),
  ]
);

export const experimentResponses = pgTable("experiment_responses", {
  id: uuid("id").defaultRandom().primaryKey(),
  roundId: uuid("round_id")
    .notNull()
    .references(() => experimentRounds.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => experimentVariants.id, { onDelete: "cascade" }),
  assignmentId: uuid("assignment_id")
    .notNull()
    .unique()
    .references(() => experimentAssignments.id, { onDelete: "cascade" }),
  expressivenessScore: integer("expressiveness_score").notNull(),
  clarityScore: integer("clarity_score").notNull(),
  isDemo: boolean("is_demo").default(false).notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
});

export const methodologyNotes = pgTable("methodology_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  operationalizationKk: text("operationalization_kk").notNull(),
  operationalizationRu: text("operationalization_ru").notNull(),
  hypothesesKk: text("hypotheses_kk").notNull(),
  hypothesesRu: text("hypotheses_ru").notNull(),
  interpretationLimitsKk: text("interpretation_limits_kk").notNull(),
  interpretationLimitsRu: text("interpretation_limits_ru").notNull(),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
