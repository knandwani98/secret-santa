import { jsonError } from "@/lib/errors";
import { revealMatch } from "@/lib/game";
import { handleGameError, requireRoomPlayer } from "@/lib/guard";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!rateLimit(`reveal:${clientIp(request)}`, 30, 60_000)) {
      return jsonError("Too many requests.", 429);
    }

    const { id } = await params;
    const result = await requireRoomPlayer(id);
    if (!result.ok) return result.error;

    const revealed = await revealMatch(result.player);
    return Response.json({
      match: revealed.match,
      firstReveal: revealed.firstReveal,
    });
  } catch (error) {
    return handleGameError(error);
  }
}
