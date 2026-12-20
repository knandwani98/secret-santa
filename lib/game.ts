import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { drawAssignments } from "./draw";
import {
  ALREADY_STARTED_ERROR,
  GENERIC_ERROR,
  INVITE_USED_ERROR,
  LOOSEN_BLOCKS_ERROR,
} from "./errors";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_ROOM_NAME_LENGTH,
  MIN_PLAYERS,
  normalizeName,
} from "./names";
import { applyReveal } from "./reveal";
import { players, rooms, type Player, type Room } from "./schema";
import { createInviteToken } from "./tokens";
import type { GoogleIdentity } from "./auth";

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function publicPlayer(player: Player) {
  return {
    id: player.id,
    name: player.name,
    claimed: Boolean(player.googleSub),
    googleEmail: player.googleEmail,
    imageUrl: player.imageUrl,
    blockedPlayerId: player.blockedPlayerId,
  };
}

export async function createRoom(identity: GoogleIdentity, rawName: string) {
  const name = normalizeName(rawName);
  if (!name) throw new GameError("Enter a room name.");
  if (name.length > MAX_ROOM_NAME_LENGTH) {
    throw new GameError("Keep the room name shorter.");
  }

  const adminName = normalizeName(identity.displayName).slice(0, MAX_NAME_LENGTH);

  return db.transaction(async (tx) => {
    const [room] = await tx
      .insert(rooms)
      .values({
        name,
        adminGoogleSub: identity.googleSub,
        status: "open",
      })
      .returning();

    const [admin] = await tx
      .insert(players)
      .values({
        roomId: room.id,
        name: adminName || "Admin",
        inviteToken: createInviteToken(),
        googleSub: identity.googleSub,
        googleEmail: identity.email,
        imageUrl: identity.imageUrl,
      })
      .returning();

    return { room, admin };
  });
}

export async function listRoomsForUser(googleSub: string) {
  const rows = await db
    .select({
      id: rooms.id,
      name: rooms.name,
      status: rooms.status,
      adminGoogleSub: rooms.adminGoogleSub,
      playerCount: sql<number>`(
        select count(*)::int
        from ${players} as room_players
        where room_players.room_id = ${rooms.id}
      )`,
    })
    .from(players)
    .innerJoin(rooms, eq(players.roomId, rooms.id))
    .where(eq(players.googleSub, googleSub));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    isAdmin: row.adminGoogleSub === googleSub,
    playerCount: row.playerCount,
  }));
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export async function getRoom(roomId: string) {
  if (!isUuid(roomId)) return null;
  const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
  return room ?? null;
}

export async function getRoomBundle(roomId: string) {
  if (!isUuid(roomId)) return null;
  const rows = await db
    .select({
      room: rooms,
      player: players,
    })
    .from(rooms)
    .leftJoin(players, eq(players.roomId, rooms.id))
    .where(eq(rooms.id, roomId));

  if (rows.length === 0) return null;

  return {
    room: rows[0].room,
    roster: rows.flatMap((row) => (row.player ? [row.player] : [])),
  };
}

export async function renameRoom(room: Room, rawName: string) {
  const name = normalizeName(rawName);
  if (!name) throw new GameError("Enter a room name.");
  if (name.length > MAX_ROOM_NAME_LENGTH) {
    throw new GameError("Keep the room name shorter.");
  }

  const [updated] = await db
    .update(rooms)
    .set({ name })
    .where(eq(rooms.id, room.id))
    .returning();

  return updated;
}

export async function deleteRoom(roomId: string) {
  await db.delete(rooms).where(eq(rooms.id, roomId));
}

export async function getPlayers(roomId: string) {
  return db.select().from(players).where(eq(players.roomId, roomId));
}

export async function syncPlayerImage(
  player: Player,
  imageUrl: string | null,
) {
  if (!imageUrl || player.imageUrl === imageUrl) return player;
  const [updated] = await db
    .update(players)
    .set({ imageUrl })
    .where(eq(players.id, player.id))
    .returning();
  return updated ?? player;
}

export async function getPlayerByGoogle(roomId: string, googleSub: string) {
  const [player] = await db
    .select()
    .from(players)
    .where(and(eq(players.roomId, roomId), eq(players.googleSub, googleSub)))
    .limit(1);
  return player ?? null;
}

export async function getPlayerByToken(token: string) {
  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.inviteToken, token))
    .limit(1);
  return player ?? null;
}

export function toAdminLobby(room: Room, roster: Player[]) {
  return {
    id: room.id,
    name: room.name,
    status: room.status,
    players: roster.map((player) => ({
      id: player.id,
      name: player.name,
      inviteToken: player.inviteToken,
      claimed: Boolean(player.googleSub),
      googleEmail: player.googleEmail,
      imageUrl: player.imageUrl,
      blockedPlayerId: player.blockedPlayerId,
      isAdminSlot: player.googleSub === room.adminGoogleSub,
    })),
  };
}

export function toPlayerRoom(room: Room, roster: Player[], me: Player) {
  return {
    id: room.id,
    name: room.name,
    status: room.status,
    me: {
      id: me.id,
      name: me.name,
      revealed: Boolean(me.revealedAt),
    },
    players: roster.map(publicPlayer),
  };
}

export async function addPlayerSlot(
  room: Room,
  rawName: string,
  roster?: Player[],
) {
  if (room.status !== "open") throw new GameError(ALREADY_STARTED_ERROR, 409);

  const name = normalizeName(rawName);
  if (!name) throw new GameError("Enter a player name.");
  if (name.length > MAX_NAME_LENGTH) {
    throw new GameError(`Keep names under ${MAX_NAME_LENGTH} characters.`);
  }

  const current = roster ?? (await getPlayers(room.id));
  if (current.length >= MAX_PLAYERS) {
    throw new GameError(`Rooms can have at most ${MAX_PLAYERS} players.`);
  }
  if (current.some((player) => player.name.toLowerCase() === name.toLowerCase())) {
    throw new GameError("That name is already on the list.");
  }

  const [player] = await db
    .insert(players)
    .values({
      roomId: room.id,
      name,
      inviteToken: createInviteToken(),
    })
    .returning();

  return [...current, player];
}

export async function removePlayerSlot(
  room: Room,
  playerId: string,
  roster?: Player[],
) {
  if (room.status !== "open") throw new GameError(ALREADY_STARTED_ERROR, 409);

  const current = roster ?? (await getPlayers(room.id));
  const target = current.find((player) => player.id === playerId);
  if (!target) throw new GameError("Player not found.", 404);
  if (target.googleSub === room.adminGoogleSub) {
    throw new GameError("The admin slot cannot be removed.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(players)
      .set({ blockedPlayerId: null })
      .where(
        and(eq(players.roomId, room.id), eq(players.blockedPlayerId, playerId)),
      );
    await tx.delete(players).where(eq(players.id, playerId));
  });

  return current
    .filter((player) => player.id !== playerId)
    .map((player) =>
      player.blockedPlayerId === playerId
        ? { ...player, blockedPlayerId: null }
        : player,
    );
}

export async function setPlayerBlock(
  room: Room,
  playerId: string,
  blockedPlayerId: string | null,
  bothWays: boolean,
  roster?: Player[],
) {
  if (room.status !== "open") throw new GameError(ALREADY_STARTED_ERROR, 409);

  const current = roster ?? (await getPlayers(room.id));
  const target = current.find((player) => player.id === playerId);
  if (!target) throw new GameError("Player not found.", 404);

  if (blockedPlayerId) {
    if (blockedPlayerId === playerId) {
      throw new GameError("A player cannot block themselves.");
    }
    if (!current.some((player) => player.id === blockedPlayerId)) {
      throw new GameError("Player not found.", 404);
    }
  }

  const previous = target.blockedPlayerId;
  await db.transaction(async (tx) => {
    await tx
      .update(players)
      .set({ blockedPlayerId })
      .where(eq(players.id, playerId));

    if (bothWays && blockedPlayerId) {
      await tx
        .update(players)
        .set({ blockedPlayerId: playerId })
        .where(eq(players.id, blockedPlayerId));
    } else if (previous && previous !== blockedPlayerId) {
      const other = current.find((player) => player.id === previous);
      if (other?.blockedPlayerId === playerId) {
        await tx
          .update(players)
          .set({ blockedPlayerId: null })
          .where(eq(players.id, previous));
      }
    }
  });

  return current.map((player) => {
    if (player.id === playerId) return { ...player, blockedPlayerId };
    if (bothWays && blockedPlayerId && player.id === blockedPlayerId) {
      return { ...player, blockedPlayerId: playerId };
    }
    if (
      previous &&
      previous !== blockedPlayerId &&
      player.id === previous &&
      player.blockedPlayerId === playerId
    ) {
      return { ...player, blockedPlayerId: null };
    }
    return player;
  });
}

export async function claimInvite(token: string, identity: GoogleIdentity) {
  const player = await getPlayerByToken(token);
  if (!player) throw new GameError("Invite not found.", 404);

  const room = await getRoom(player.roomId);
  if (!room) throw new GameError("Invite not found.", 404);

  if (player.googleSub && player.googleSub !== identity.googleSub) {
    throw new GameError(INVITE_USED_ERROR, 409);
  }

  const existing = await getPlayerByGoogle(room.id, identity.googleSub);
  if (existing && existing.id !== player.id) {
    throw new GameError("This Google account already joined this room.", 409);
  }

  if (!player.googleSub) {
    if (room.status !== "open") {
      throw new GameError("This room has already started.", 409);
    }
    await db
      .update(players)
      .set({
        googleSub: identity.googleSub,
        googleEmail: identity.email,
        imageUrl: identity.imageUrl,
      })
      .where(and(eq(players.id, player.id), sql`${players.googleSub} IS NULL`));
  }

  const claimed = await getPlayerByToken(token);
  if (!claimed?.googleSub) throw new GameError(GENERIC_ERROR, 500);
  if (claimed.googleSub !== identity.googleSub) {
    throw new GameError(INVITE_USED_ERROR, 409);
  }

  return { room, player: claimed };
}

export async function startRoom(roomId: string) {
  return db.transaction(async (tx) => {
    const locked = await tx.execute<{
      id: string;
      status: string;
    }>(sql`SELECT id, status FROM rooms WHERE id = ${roomId} FOR UPDATE`);

    const room = locked.rows[0];
    if (!room) throw new GameError("Room not found.", 404);
    if (room.status !== "open") throw new GameError(ALREADY_STARTED_ERROR, 409);

    const roster = await tx
      .select()
      .from(players)
      .where(eq(players.roomId, roomId));

    if (roster.length < MIN_PLAYERS) {
      throw new GameError(`Add at least ${MIN_PLAYERS} players to start.`);
    }

    const assignment = drawAssignments(
      roster.map((player) => ({
        id: player.id,
        blockedPlayerId: player.blockedPlayerId,
      })),
    );

    if (!assignment) throw new GameError(LOOSEN_BLOCKS_ERROR, 409);

    for (const player of roster) {
      await tx
        .update(players)
        .set({ assignedToId: assignment[player.id] })
        .where(eq(players.id, player.id));
    }

    await tx
      .update(rooms)
      .set({ status: "started" })
      .where(eq(rooms.id, roomId));

    return { started: true };
  });
}

export async function revealMatch(player: Player) {
  const room = await getRoom(player.roomId);
  if (!room || room.status !== "started") {
    throw new GameError("The draw has not started.", 409);
  }

  const result = applyReveal({
    assignedToId: player.assignedToId,
    revealedAt: player.revealedAt,
  });

  if (result.firstReveal) {
    await db
      .update(players)
      .set({ revealedAt: result.revealedAt })
      .where(
        and(eq(players.id, player.id), sql`${players.revealedAt} IS NULL`),
      );
  }

  const [fresh] = await db
    .select()
    .from(players)
    .where(eq(players.id, player.id))
    .limit(1);

  if (!fresh?.assignedToId) throw new GameError(GENERIC_ERROR, 500);

  const [match] = await db
    .select({ id: players.id, name: players.name })
    .from(players)
    .where(eq(players.id, fresh.assignedToId))
    .limit(1);

  if (!match) throw new GameError(GENERIC_ERROR, 500);

  return {
    match,
    firstReveal: !player.revealedAt,
    assignedToId: fresh.assignedToId,
  };
}

export async function getOwnMatch(player: Player) {
  if (!player.revealedAt || !player.assignedToId) return null;
  const [match] = await db
    .select({ id: players.id, name: players.name })
    .from(players)
    .where(eq(players.id, player.assignedToId))
    .limit(1);
  return match ?? null;
}
