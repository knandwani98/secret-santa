import { requireGoogleIdentity } from "./auth";
import { jsonError } from "./errors";
import { GameError, getRoomBundle, syncPlayerImage } from "./game";

export async function requireIdentity() {
  const identity = await requireGoogleIdentity();
  if (!identity) {
    return {
      ok: false as const,
      error: jsonError("Sign in with Google to continue.", 401),
    };
  }
  return { ok: true as const, identity };
}

export async function requireRoomPlayer(roomId: string) {
  const bundle = await getRoomBundle(roomId);
  if (!bundle) {
    return { ok: false as const, error: jsonError("Room not found.", 404) };
  }

  const authResult = await requireIdentity();
  if (!authResult.ok) return authResult;

  const player = bundle.roster.find(
    (entry) => entry.googleSub === authResult.identity.googleSub,
  );
  if (!player) {
    return {
      ok: false as const,
      error: jsonError("You are not in this room.", 403),
    };
  }

  const synced = await syncPlayerImage(player, authResult.identity.imageUrl);
  const roster = bundle.roster.map((entry) =>
    entry.id === synced.id ? synced : entry,
  );

  return {
    ok: true as const,
    identity: authResult.identity,
    room: bundle.room,
    player: synced,
    roster,
  };
}

export async function requireAdmin(roomId: string) {
  const result = await requireRoomPlayer(roomId);
  if (!result.ok) return result;
  if (result.room.adminGoogleSub !== result.identity.googleSub) {
    return {
      ok: false as const,
      error: jsonError("Only the admin can do that.", 403),
    };
  }
  return result;
}

export function handleGameError(error: unknown) {
  if (error instanceof GameError) {
    return jsonError(error.message, error.status);
  }
  console.error(error);
  return jsonError("Something went wrong.", 500);
}
