export type DrawPlayer = {
  id: string;
  blockedPlayerId: string | null;
};

function shuffle<T>(items: T[], random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function drawAssignments(
  players: DrawPlayer[],
  random = Math.random,
): Record<string, string> | null {
  if (players.length < 2) return null;

  const givers = shuffle(players, random);
  const assignment: Record<string, string> = {};
  const used = new Set<string>();

  function search(index: number): boolean {
    if (index === givers.length) return true;

    const giver = givers[index];
    const candidates = shuffle(
      players
        .map((player) => player.id)
        .filter(
          (id) =>
            id !== giver.id &&
            id !== giver.blockedPlayerId &&
            !used.has(id),
        ),
      random,
    );

    for (const receiverId of candidates) {
      assignment[giver.id] = receiverId;
      used.add(receiverId);
      if (search(index + 1)) return true;
      used.delete(receiverId);
      delete assignment[giver.id];
    }

    return false;
  }

  return search(0) ? assignment : null;
}
