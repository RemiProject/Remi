-- Barcode scanning (version 4).
-- "label": what a packaged product's own label says, imported with the catalogue (data/products-mena.csv):
--   { "per": "100g"|"100ml", "calories", "proteinG", "carbsG", "fatG", "fiberG", "sugarG", "sodiumMg", "servingG", "nameAr", "source", "sourceUrl" }
-- Nutrition for logging still comes from the linked catalogue food; the label is shown alongside it.
ALTER TABLE "Product" ADD COLUMN "label" jsonb;

-- Barcodes looked up outside the curated catalogue (Open Food Facts), cached so a product is fetched once.
-- "found" = false caches a miss too, so repeated scans of an unknown code don't hit the external service.
CREATE TABLE "ProductLookup" (
  "barcode"   text PRIMARY KEY CHECK ("barcode" ~ '^[0-9]{8,14}$'),
  "found"     boolean NOT NULL,
  "payload"   jsonb,
  "fetchedAt" timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON TABLE "ProductLookup" TO kitchen_runtime;
