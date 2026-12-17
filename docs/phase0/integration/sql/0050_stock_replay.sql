-- Original caller-supplied batch fields. Never infer historical inputs from mutable batches.
ALTER TABLE "FoodEvent" ADD COLUMN "batchInputHash" text
  CHECK ("batchInputHash" IS NULL OR "batchInputHash" ~ '^[0-9a-f]{64}$');
