CREATE TABLE "film_polls" (
	"film_slug" text NOT NULL,
	"device_id" text NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "film_polls_film_slug_device_id_kind_pk" PRIMARY KEY("film_slug","device_id","kind")
);
--> statement-breakpoint
CREATE INDEX "film_polls_film_idx" ON "film_polls" USING btree ("film_slug","kind");