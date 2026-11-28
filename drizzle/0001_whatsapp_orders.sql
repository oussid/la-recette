ALTER TABLE "order" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "order" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "number" integer NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "order_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1001 CACHE 1);--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "guest_token" text;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_number_unique" UNIQUE("number");