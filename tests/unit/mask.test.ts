import { describe, it, expect } from "vitest";
import { maskEmail, maskPhone } from "../../lib/utils/mask";

describe("maskEmail", () => {
  it("masks characters after first two", () => {
    expect(maskEmail("agent@example.com")).toBe("ag***@example.com");
  });

  it("handles missing domain", () => {
    expect(maskEmail("invalid" as any)).toBe("***");
  });
});

describe("maskPhone", () => {
  it("reveals only last four digits", () => {
    expect(maskPhone("+1 (555) 010-1234")).toBe("********1234");
  });

  it("handles short numbers", () => {
    expect(maskPhone("1234")).toBe("***");
  });
});
