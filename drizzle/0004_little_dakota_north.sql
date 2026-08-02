CREATE TABLE "social_challenge_acceptances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenge_id" uuid NOT NULL,
	"player_id" text NOT NULL,
	"player_character" jsonb NOT NULL,
	"player_clone_count" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_challenge_acceptance_clone_count_check" CHECK ("social_challenge_acceptances"."player_clone_count" between 1 and 80)
);
--> statement-breakpoint
ALTER TABLE "social_challenge_attempts" ADD COLUMN "acceptance_id" uuid;--> statement-breakpoint
ALTER TABLE "social_challenge_acceptances" ADD CONSTRAINT "social_challenge_acceptances_challenge_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."social_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_challenge_acceptances" ADD CONSTRAINT "social_challenge_acceptances_player_profile_fk" FOREIGN KEY ("player_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "social_challenge_acceptances_challenge_idx" ON "social_challenge_acceptances" USING btree ("challenge_id","created_at");--> statement-breakpoint
CREATE INDEX "social_challenge_acceptances_player_idx" ON "social_challenge_acceptances" USING btree ("player_id","created_at");--> statement-breakpoint
ALTER TABLE "social_challenge_attempts" ADD CONSTRAINT "social_challenge_attempts_acceptance_fk" FOREIGN KEY ("acceptance_id") REFERENCES "public"."social_challenge_acceptances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "social_challenge_attempt_acceptance_idx" ON "social_challenge_attempts" USING btree ("acceptance_id");