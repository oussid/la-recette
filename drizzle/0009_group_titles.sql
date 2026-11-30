ALTER TABLE "product_modifier_section" ALTER COLUMN "label" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "modifier_group" ADD COLUMN "included_title" text;--> statement-breakpoint
ALTER TABLE "modifier_group" ADD COLUMN "paid_title" text;--> statement-breakpoint
ALTER TABLE "order_item_modifier" ADD COLUMN "group_name" text;