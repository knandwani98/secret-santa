import { setInviteCookie } from "@/lib/auth";
import { jsonError } from "@/lib/errors";
import { getPlayerByToken } from "@/lib/game";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!rateLimit(`invite:${clientIp(request)}`, 40, 60_000)) {
    return jsonError("Too many requests.", 429);
  }

  const { token } = await params;
  const player = await getPlayerByToken(token);
  if (!player) return jsonError("Invite not found.", 404);

  await setInviteCookie(token);
  return Response.json({ ok: true });
}
