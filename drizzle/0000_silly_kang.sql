CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"name" text NOT NULL,
	"invite_token" text NOT NULL,
	"google_sub" text,
	"google_email" text,
	"blocked_player_id" uuid,
	"assigned_to_id" uuid,
	"session_id" text,
	"revealed_at" timestamp with time zone,
	CONSTRAINT "players_invite_token_unique" UNIQUE("invite_token"),
	CONSTRAINT "players_room_google_sub" UNIQUE("room_id","google_sub"),
	CONSTRAINT "players_room_assigned_to" UNIQUE("room_id","assigned_to_id"),
	CONSTRAINT "players_block_not_self" CHECK ("players"."blocked_player_id" IS NULL OR "players"."blocked_player_id" <> "players"."id"),
	CONSTRAINT "players_assign_not_self" CHECK ("players"."assigned_to_id" IS NULL OR "players"."assigned_to_id" <> "players"."id")
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"admin_google_sub" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;