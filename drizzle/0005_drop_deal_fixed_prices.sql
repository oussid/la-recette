ALTER TABLE "deal" DROP CONSTRAINT "deal_price_positive";--> statement-breakpoint
ALTER TABLE "deal_slot_product" DROP CONSTRAINT "dsp_extra_price_positive";--> statement-breakpoint
ALTER TABLE "deal" DROP COLUMN "price";--> statement-breakpoint
ALTER TABLE "deal_slot_product" DROP COLUMN "extra_price";