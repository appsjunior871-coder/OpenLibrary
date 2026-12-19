CREATE TABLE "document_annotations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "document_id" uuid NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
  "page_number" integer NOT NULL,
  "selected_text" text DEFAULT '' NOT NULL,
  "note" text NOT NULL,
  "color" text DEFAULT 'yellow' NOT NULL,
  "quote_start" integer,
  "quote_end" integer,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "ai_conversations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "document_id" uuid NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "ai_messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "conversation_id" uuid NOT NULL REFERENCES "ai_conversations"("id") ON DELETE CASCADE,
  "role" text NOT NULL,
  "content" text NOT NULL,
  "page_references" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "flashcards" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "document_id" uuid REFERENCES "documents"("id") ON DELETE CASCADE,
  "subject" text DEFAULT '' NOT NULL,
  "question" text NOT NULL,
  "answer" text NOT NULL,
  "repetitions" integer DEFAULT 0 NOT NULL,
  "interval_days" integer DEFAULT 0 NOT NULL,
  "ease_factor" real DEFAULT 2.5 NOT NULL,
  "due_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "quizzes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "document_id" uuid NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "items" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE "quiz_attempts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "quiz_id" uuid NOT NULL REFERENCES "quizzes"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "answers" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "score" integer NOT NULL,
  "max_score" integer NOT NULL,
  "completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE INDEX "document_annotations_user_document_idx" ON "document_annotations" ("user_id", "document_id");
--> statement-breakpoint
CREATE INDEX "document_annotations_document_page_idx" ON "document_annotations" ("document_id", "page_number");
--> statement-breakpoint
CREATE INDEX "ai_conversations_user_document_idx" ON "ai_conversations" ("user_id", "document_id");
--> statement-breakpoint
CREATE INDEX "ai_messages_conversation_idx" ON "ai_messages" ("conversation_id", "created_at");
--> statement-breakpoint
CREATE INDEX "flashcards_user_due_idx" ON "flashcards" ("user_id", "due_at");
--> statement-breakpoint
CREATE INDEX "flashcards_document_idx" ON "flashcards" ("document_id");
--> statement-breakpoint
CREATE INDEX "quizzes_user_document_idx" ON "quizzes" ("user_id", "document_id");
--> statement-breakpoint
CREATE INDEX "quiz_attempts_quiz_user_idx" ON "quiz_attempts" ("quiz_id", "user_id");
