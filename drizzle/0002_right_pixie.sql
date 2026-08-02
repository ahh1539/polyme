CREATE TABLE "friendships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requester_id" text NOT NULL,
	"addressee_id" text NOT NULL,
	"status" varchar(16) DEFAULT 'accepted' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_challenge_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenge_id" uuid NOT NULL,
	"player_id" text NOT NULL,
	"player_character" jsonb NOT NULL,
	"player_clone_count" integer NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mode" varchar(16) NOT NULL,
	"sender_id" text NOT NULL,
	"recipient_id" text NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"handle" varchar(20) NOT NULL,
	"friend_code" varchar(6) NOT NULL,
	"display_name" varchar(96) NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "friendships_requester_addressee_idx" ON "friendships" USING btree ("requester_id","addressee_id");--> statement-breakpoint
CREATE INDEX "friendships_requester_idx" ON "friendships" USING btree ("requester_id");--> statement-breakpoint
CREATE INDEX "friendships_addressee_idx" ON "friendships" USING btree ("addressee_id");--> statement-breakpoint
CREATE INDEX "social_challenge_attempts_challenge_idx" ON "social_challenge_attempts" USING btree ("challenge_id","created_at");--> statement-breakpoint
CREATE INDEX "social_challenge_attempts_player_idx" ON "social_challenge_attempts" USING btree ("player_id","created_at");--> statement-breakpoint
CREATE INDEX "social_challenges_recipient_idx" ON "social_challenges" USING btree ("recipient_id","created_at");--> statement-breakpoint
CREATE INDEX "social_challenges_sender_idx" ON "social_challenges" USING btree ("sender_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "social_profiles_handle_idx" ON "social_profiles" USING btree ("handle");--> statement-breakpoint
CREATE UNIQUE INDEX "social_profiles_friend_code_idx" ON "social_profiles" USING btree ("friend_code");