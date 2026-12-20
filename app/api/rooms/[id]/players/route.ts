import { jsonError } from "@/lib/errors";
import { addPlayerSlot, toAdminLobby } from "@/lib/game";
import { handleGameError, requireAdmin } from "@/lib/guard";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;

    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string") {
      return jsonError("Enter a player name.", 400);
    }

    const roster = await addPlayerSlot(result.room, body.name, result.roster);
    return Response.json(toAdminLobby(result.room, roster));
  } catch (error) {
    return handleGameError(error);
  }
}
