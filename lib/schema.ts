import { sql } from "drizzle-orm";
import {
  check,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const rooms = pgTable("rooms", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  adminGoogleSub: text("admin_google_sub").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const players = pgTable(
  "players",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    inviteToken: text("invite_token").notNull().unique(),
    googleSub: text("google_sub"),
    googleEmail: text("google_email"),
    imageUrl: text("image_url"),
    blockedPlayerId: uuid("blocked_player_id"),
    assignedToId: uuid("assigned_to_id"),
    revealedAt: timestamp("revealed_at", { withTimezone: true }),
  },
  (table) => [
    unique("players_room_google_sub").on(table.roomId, table.googleSub),
    unique("players_room_assigned_to").on(table.roomId, table.assignedToId),
    check(
      "players_block_not_self",
      sql`${table.blockedPlayerId} IS NULL OR ${table.blockedPlayerId} <> ${table.id}`,
    ),
    check(
      "players_assign_not_self",
      sql`${table.assignedToId} IS NULL OR ${table.assignedToId} <> ${table.id}`,
    ),
  ],
);

export type Room = typeof rooms.$inferSelect;
export type Player = typeof players.$inferSelect;
