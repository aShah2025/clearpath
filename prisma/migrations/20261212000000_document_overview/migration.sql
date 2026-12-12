-- At-a-glance overview for each document.
ALTER TABLE "documents"
  ADD COLUMN "document_type" VARCHAR(120),
  ADD COLUMN "key_facts" JSONB,
  ADD COLUMN "call_script" TEXT;
