CREATE TABLE "store_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"accepting_orders" boolean NOT NULL,
	"pause_message" text,
	"whatsapp_number" text,
	"delivery_enabled" boolean NOT NULL,
	"delivery_fee" integer DEFAULT 0 NOT NULL,
	"delivery_minimum" integer DEFAULT 0 NOT NULL,
	"delivery_eta" text NOT NULL,
	"pickup_enabled" boolean NOT NULL,
	"pickup_address" text,
	"hours_enabled" boolean NOT NULL,
	"opening_hours" jsonb NOT NULL,
	"district" text NOT NULL,
	"city" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_settings_single_row" CHECK ("store_settings"."id" = 1),
	CONSTRAINT "store_settings_fulfilment" CHECK ("store_settings"."delivery_enabled" or "store_settings"."pickup_enabled")
);
