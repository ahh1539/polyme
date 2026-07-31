CREATE TABLE "characters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"source_key" varchar(128) NOT NULL,
	"name" varchar(48) NOT NULL,
	"config" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "characters_user_source_key_idx" ON "characters" USING btree ("user_id","source_key");--> statement-breakpoint
CREATE INDEX "characters_user_updated_idx" ON "characters" USING btree ("user_id","updated_at");