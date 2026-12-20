import { getOwnMatch } from "@/lib/game";
import { handleGameError, requireRoomPlayer } from "@/lib/guard";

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
      player: { id: result.player.id, name: result.player.name },
      revealed: Boolean(result.player.revealedAt),
      match,
    });
  } catch (error) {
    return handleGameError(error);
  }
}
