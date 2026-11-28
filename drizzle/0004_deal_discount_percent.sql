ALTER TABLE "deal" ADD COLUMN "discount_percent" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
-- Existing fixed-price deals: the reduction their price gave off the cheapest combination
-- (each slot's cheapest product), kept within the allowed 1–90 % range.
UPDATE "deal" SET "discount_percent" = LEAST(90, GREATEST(1, ROUND(100 - 100.0 * "deal"."price" / "cheapest"."original")))
FROM (
  SELECT "deal_slot"."deal_id", SUM("slot_min"."base") AS "original"
  FROM (
    SELECT "deal_slot_product"."slot_id", MIN("product"."base_price") AS "base"
    FROM "deal_slot_product"
    JOIN "product" ON "product"."id" = "deal_slot_product"."product_id"
    GROUP BY "deal_slot_product"."slot_id"
  ) AS "slot_min"
  JOIN "deal_slot" ON "deal_slot"."id" = "slot_min"."slot_id"
  GROUP BY "deal_slot"."deal_id"
) AS "cheapest"
WHERE "cheapest"."deal_id" = "deal"."id" AND "cheapest"."original" > 0;--> statement-breakpoint
ALTER TABLE "deal" ADD CONSTRAINT "deal_discount_percent_range" CHECK ("deal"."discount_percent" BETWEEN 1 AND 90);
