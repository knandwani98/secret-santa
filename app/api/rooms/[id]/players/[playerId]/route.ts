import { jsonError } from "@/lib/errors";
import { removePlayerSlot, setPlayerBlock, toAdminLobby } from "@/lib/game";
import { handleGameError, requireAdmin } from "@/lib/guard";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    const { id, playerId } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;

    const body = (await request.json()) as {
      blockedPlayerId?: unknown;
      bothWays?: unknown;
    };

    const blockedPlayerId =
      body.blockedPlayerId === null || body.blockedPlayerId === ""
        ? null
        : typeof body.blockedPlayerId === "string"
          ? body.blockedPlayerId
          : undefined;

    if (blockedPlayerId === undefined) {
      return jsonError("Choose a blocked player.", 400);
    }

    const roster = await setPlayerBlock(
      result.room,
      playerId,
      blockedPlayerId,
      Boolean(body.bothWays),
      result.roster,
    );
    return Response.json(toAdminLobby(result.room, roster));
  } catch (error) {
    return handleGameError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; playerId: string }> },
) {
  try {
    const { id, playerId } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;
    const roster = await removePlayerSlot(result.room, playerId, result.roster);
    return Response.json(toAdminLobby(result.room, roster));
  } catch (error) {
    return handleGameError(error);
  }
}
