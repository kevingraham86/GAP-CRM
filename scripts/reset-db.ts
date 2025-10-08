import { Pool } from "pg";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL not set");
  }
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query(`
      do $$
      begin
        execute 'drop schema if exists public cascade';
        execute 'create schema public';
        execute 'grant usage on schema public to public';
      end $$;
    `);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
