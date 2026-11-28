ALTER TABLE "product_modifier_section" DROP CONSTRAINT "pms_bounds";--> statement-breakpoint
ALTER TABLE "product_modifier_section" ADD COLUMN "included" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Sections that gave free picks become included sections; the rest stay paid.
UPDATE "product_modifier_section" SET "included" = "free_quantity" > 0;--> statement-breakpoint
ALTER TABLE "product_modifier_section" ADD CONSTRAINT "pms_bounds" CHECK ("product_modifier_section"."min_select" >= 0 AND "product_modifier_section"."max_select" >= 1 AND "product_modifier_section"."min_select" <= "product_modifier_section"."max_select" AND "product_modifier_section"."max_per_option" >= 1);