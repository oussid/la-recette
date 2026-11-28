ALTER TABLE "category" DROP CONSTRAINT "category_slug_unique";--> statement-breakpoint
ALTER TABLE "product" DROP CONSTRAINT "product_slug_unique";--> statement-breakpoint
ALTER TABLE "deal" DROP CONSTRAINT "deal_slug_unique";--> statement-breakpoint
ALTER TABLE "category" DROP COLUMN "slug";--> statement-breakpoint
ALTER TABLE "product" DROP COLUMN "slug";--> statement-breakpoint
ALTER TABLE "deal" DROP COLUMN "slug";