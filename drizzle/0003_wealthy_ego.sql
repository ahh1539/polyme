ALTER TABLE "social_challenge_attempts" ADD COLUMN "attempt_key" varchar(64);--> statement-breakpoint
ALTER TABLE "social_challenges" ADD COLUMN "accepted_player_character" jsonb;--> statement-breakpoint
ALTER TABLE "social_challenges" ADD COLUMN "accepted_player_clone_count" integer;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_requester_profile_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_addressee_profile_fk" FOREIGN KEY ("addressee_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_challenge_attempts" ADD CONSTRAINT "social_challenge_attempts_challenge_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."social_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_challenge_attempts" ADD CONSTRAINT "social_challenge_attempts_player_profile_fk" FOREIGN KEY ("player_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_challenges" ADD CONSTRAINT "social_challenges_sender_profile_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_challenges" ADD CONSTRAINT "social_challenges_recipient_profile_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "friendships_canonical_pair_idx" ON "friendships" USING btree (least("requester_id", "addressee_id"),greatest("requester_id", "addressee_id"));--> statement-breakpoint
CREATE UNIQUE INDEX "social_challenge_attempt_key_idx" ON "social_challenge_attempts" USING btree ("challenge_id","attempt_key");--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_distinct_players_check" CHECK ("friendships"."requester_id" <> "friendships"."addressee_id");--> statement-breakpoint
ALTER TABLE "social_challenge_attempts" ADD CONSTRAINT "social_challenge_attempt_clone_count_check" CHECK ("social_challenge_attempts"."player_clone_count" between 1 and 80);--> statement-breakpoint
ALTER TABLE "social_challenges" ADD CONSTRAINT "social_challenges_mode_check" CHECK ("social_challenges"."mode" in ('duel', 'squad'));--> statement-breakpoint
ALTER TABLE "social_challenges" ADD CONSTRAINT "social_challenges_status_check" CHECK ("social_challenges"."status" in ('pending', 'accepted', 'declined'));--> statement-breakpoint
ALTER TABLE "social_challenges" ADD CONSTRAINT "social_challenges_distinct_players_check" CHECK ("social_challenges"."sender_id" <> "social_challenges"."recipient_id");