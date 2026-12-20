export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export const GENERIC_ERROR = "Something went wrong.";
export const INVITE_USED_ERROR = "This invite has already been used.";
export const ALREADY_STARTED_ERROR = "already started";
export const LOOSEN_BLOCKS_ERROR =
  "No valid draw exists. Loosen the blocks and try again.";
