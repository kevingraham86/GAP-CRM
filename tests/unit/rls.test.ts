import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";

const sql = readFileSync("supabase/migrations/0001_init.sql", "utf8");

describe("RLS policies", () => {
  it("includes leads update policy", () => {
    expect(sql).toMatch(/create policy leads_update/);
    expect(sql).toMatch(/owner_id = nullif/);
  });

  it("masks email using function", () => {
    expect(sql).toMatch(/mask_for_non_owner/);
  });
});
