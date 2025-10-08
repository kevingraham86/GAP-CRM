import { readFile, readdir } from "fs/promises";
import { join } from "path";
import { Pool } from "pg";

async function runSql(pool: Pool, sql: string) {
  if (!sql.trim()) return;
  await pool.query(sql);
}

async function main() {
  const mode = process.argv[2];
  if (!mode) {
    throw new Error("Usage: run-sql <migrate|seed>");
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL not set");
  }
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    if (mode === "migrate") {
      const files = (await readdir("supabase/migrations")).filter((file) => file.endsWith(".sql")).sort();
      for (const file of files) {
        const sql = await readFile(join("supabase/migrations", file), "utf8");
        await runSql(pool, sql);
      }
    } else if (mode === "seed") {
      const sql = await readFile("supabase/seed.sql", "utf8");
      await runSql(pool, sql);
    } else {
      throw new Error(`Unknown mode: ${mode}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
