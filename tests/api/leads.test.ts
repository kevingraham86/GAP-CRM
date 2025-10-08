import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../lib/auth/session", () => ({
  getSessionUser: vi.fn().mockResolvedValue({ id: "user-1", role: "agent", teamIds: [] })
}));

vi.mock("../../lib/services/leads", () => ({
  claimLead: vi.fn().mockResolvedValue({ id: "lead-1", owner_id: "user-1" }),
  assignLead: vi.fn().mockResolvedValue({ id: "lead-1", owner_id: "user-2" }),
  getTimeline: vi.fn().mockResolvedValue([{ id: "act-1", entry_type: "activity", created_at: new Date().toISOString() }])
}));

describe("lead API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("claims a lead", async () => {
    const module = await import("../../app/api/leads/[id]/claim/route");
    const res = await module.POST(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({})
      }) as any,
      { params: { id: "lead-1" } }
    );
    const json = await res.json();
    expect(json.data.owner_id).toBe("user-1");
  });

  it("assigns a lead", async () => {
    const module = await import("../../app/api/leads/[id]/assign/route");
    const res = await module.POST(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ toUserId: "user-2", reason: "coverage" })
      }) as any,
      { params: { id: "lead-1" } }
    );
    const json = await res.json();
    expect(json.data.owner_id).toBe("user-2");
  });

  it("loads timeline", async () => {
    const module = await import("../../app/api/leads/[id]/timeline/route");
    const res = await module.GET(new Request("http://localhost"), { params: { id: "lead-1" } });
    const json = await res.json();
    expect(json.data).toHaveLength(1);
  });
});
