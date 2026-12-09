-- Source quotes and deadline details for each action item.
ALTER TABLE "action_items"
  ADD COLUMN "source_quote" TEXT,
  ADD COLUMN "deadline_text" TEXT,
  ADD COLUMN "deadline_verified" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "relative_days" INTEGER,
  ADD COLUMN "business_days" BOOLEAN NOT NULL DEFAULT false;
