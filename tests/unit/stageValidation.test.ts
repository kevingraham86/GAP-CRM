import { describe, it, expect } from "vitest";
import { canTransition } from "../../lib/services/leads";

describe("canTransition", () => {
  it("allows staying in same stage", () => {
    expect(canTransition("working", "working")).toBe(true);
  });

  it("prevents invalid transitions", () => {
    expect(canTransition("working", "new")).toBe(false);
  });

  it("allows defined transitions", () => {
    expect(canTransition("working", "won")).toBe(true);
  });
});
