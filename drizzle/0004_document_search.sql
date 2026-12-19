ALTER TABLE "documents" ADD COLUMN "search_vector" tsvector;
--> statement-breakpoint

CREATE INDEX "documents_search_vector_idx" ON "documents" USING GIN ("search_vector");
--> statement-breakpoint

CREATE OR REPLACE FUNCTION "documents_search_vector_update"()
RETURNS trigger AS $$
BEGIN
  NEW."search_vector" :=
    setweight(to_tsvector('simple', coalesce(NEW."title", '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW."subtitle", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."author", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW."description", '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(NEW."keywords", ' '), '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;
--> statement-breakpoint

CREATE TRIGGER "documents_search_vector_trigger"
BEFORE INSERT OR UPDATE OF "title", "subtitle", "author", "description", "keywords"
ON "documents"
FOR EACH ROW
EXECUTE FUNCTION "documents_search_vector_update"();
--> statement-breakpoint

UPDATE "documents"
SET "search_vector" =
  setweight(to_tsvector('simple', coalesce("title", '')), 'A') ||
  setweight(to_tsvector('simple', coalesce("subtitle", '')), 'B') ||
  setweight(to_tsvector('simple', coalesce("author", '')), 'B') ||
  setweight(to_tsvector('simple', coalesce("description", '')), 'C') ||
  setweight(to_tsvector('simple', coalesce(array_to_string("keywords", ' '), '')), 'C');
