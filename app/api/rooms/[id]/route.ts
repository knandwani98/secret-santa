import { jsonError } from "@/lib/errors";
import {
  deleteRoom,
  getOwnMatch,
  renameRoom,
  toAdminLobby,
  toPlayerRoom,
} from "@/lib/game";
import { handleGameError, requireAdmin, requireRoomPlayer } from "@/lib/guard";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const result = await requireRoomPlayer(id);
    if (!result.ok) return result.error;

    const match = await getOwnMatch(result.player);
    return Response.json({
      ...toPlayerRoom(result.room, result.roster, result.player),
      match,
      isAdmin: result.room.adminGoogleSub === result.identity.googleSub,
    });
  } catch (error) {
    return handleGameError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;

    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string") {
      return jsonError("Enter a room name.", 400);
    }

    const room = await renameRoom(result.room, body.name);
    return Response.json(toAdminLobby(room, result.roster));
  } catch (error) {
    return handleGameError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;
    await deleteRoom(id);
    return Response.json({ ok: true });
  } catch (error) {
    return handleGameError(error);
  }
}