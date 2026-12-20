import { startRoom, toAdminLobby } from "@/lib/game";
import { handleGameError, requireAdmin } from "@/lib/guard";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const result = await requireAdmin(id);
    if (!result.ok) return result.error;
    await startRoom(id);
    return Response.json(
      toAdminLobby({ ...result.room, status: "started" }, result.roster),
    );
  } catch (error) {
    return handleGameError(error);
  }
}
