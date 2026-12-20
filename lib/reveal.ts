export type RevealState = {
  assignedToId: string | null;
  revealedAt: Date | null;
};

export type RevealResult = {
  assignedToId: string;
  revealedAt: Date;
  firstReveal: boolean;
};

export function applyReveal(
  player: RevealState,
  now = new Date(),
): RevealResult {
  if (!player.assignedToId) {
    throw new Error("No match yet.");
  }

  if (player.revealedAt) {
    return {
      assignedToId: player.assignedToId,
      revealedAt: player.revealedAt,
      firstReveal: false,
    };
  }

  return {
    assignedToId: player.assignedToId,
    revealedAt: now,
    firstReveal: true,
  };
}
