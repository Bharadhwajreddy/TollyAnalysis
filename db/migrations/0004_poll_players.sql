CREATE TABLE "poll_players" (
	"device_id" text PRIMARY KEY NOT NULL,
	"public_id" text NOT NULL,
	"nickname" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "poll_players_public_idx" ON "poll_players" USING btree ("public_id");