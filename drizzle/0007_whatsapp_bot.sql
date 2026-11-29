CREATE TABLE "whatsapp_contact" (
	"phone" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"last_inbound_at" timestamp with time zone,
	"undeliverable_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "whatsapp_contact_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "whatsapp_inbound" (
	"message_id" text PRIMARY KEY NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "tracking_token" text;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "whatsapp_code" text;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "whatsapp_to" text;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "whatsapp_user_id" text;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "whatsapp_last_inbound_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "order_whatsapp_to_idx" ON "order" USING btree ("whatsapp_to");--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_tracking_token_unique" UNIQUE("tracking_token");