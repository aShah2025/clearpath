-- Facts read off a landlord notice, for the state-law check.
ALTER TABLE "documents" ADD COLUMN "notice_facts" JSONB;
