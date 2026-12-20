import { describe, expect, it } from "vitest";
import { drawAssignments } from "./draw";

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

describe("drawAssignments", () => {
  it("never assigns a player to themselves or repeats a receiver", () => {
    const players = [
      { id: "a", blockedPlayerId: null },
      { id: "b", blockedPlayerId: null },
      { id: "c", blockedPlayerId: null },
      { id: "d", blockedPlayerId: null },
    ];

    for (let seed = 1; seed <= 40; seed += 1) {
      const assignment = drawAssignments(players, seeded(seed));
      expect(assignment).not.toBeNull();
      const receivers = Object.values(assignment!);
      expect(new Set(receivers).size).toBe(players.length);
      for (const player of players) {
        expect(assignment![player.id]).not.toBe(player.id);
      }
    }
  });

  it("respects blocked players", () => {
    const players = [
      { id: "a", blockedPlayerId: "b" },
      { id: "b", blockedPlayerId: null },
      { id: "c", blockedPlayerId: "a" },
    ];

    const assignment = drawAssignments(players, seeded(7));
    expect(assignment).not.toBeNull();
    expect(assignment!.a).not.toBe("b");
    expect(assignment!.c).not.toBe("a");
  });

  it("returns null when the blocks make a draw impossible", () => {
    const players = [
      { id: "a", blockedPlayerId: "b" },
      { id: "b", blockedPlayerId: "a" },
      { id: "c", blockedPlayerId: "a" },
    ];
    // a can only receive c, b can only receive c, so two people need c.
    const blocked = [
      { id: "a", blockedPlayerId: "b" },
      { id: "b", blockedPlayerId: "c" },
      { id: "c", blockedPlayerId: "a" },
    ];
    expect(drawAssignments(players, seeded(3))).toBeNull();
    expect(drawAssignments(blocked, seeded(3))).not.toBeNull();
  });
});
