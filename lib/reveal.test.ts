import { describe, expect, it } from "vitest";
import { applyReveal } from "./reveal";

describe("applyReveal", () => {
  it("marks the first reveal and keeps the same assignment later", () => {
    const first = applyReveal(
      { assignedToId: "p2", revealedAt: null },
      new Date("2026-12-20T00:00:00Z"),
    );
    expect(first.firstReveal).toBe(true);
    expect(first.assignedToId).toBe("p2");

    const second = applyReveal({
      assignedToId: first.assignedToId,
      revealedAt: first.revealedAt,
    });
    expect(second.firstReveal).toBe(false);
    expect(second.assignedToId).toBe("p2");
    expect(second.revealedAt).toEqual(first.revealedAt);
  });
});
