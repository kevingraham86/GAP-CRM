import { Pool } from "pg";

let pool: Pool | undefined;

export function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL not configured");
    }

    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      statement_timeout: 10000
    });
  }

  return pool;
}

export function withUserId(userId: string | null, role?: string | null) {
  const clientPromise = getPool().connect().then(async (client) => {
    try {
      if (userId) {
        await client.query("select set_config('app.user_id', $1, false)", [userId]);
      } else {
        await client.query("select set_config('app.user_id', '', false)");
      }
      if (role) {
        await client.query("select set_config('app.role', $1, false)", [role]);
      } else {
        await client.query("select set_config('app.role', '', false)");
      }
      return client;
    } catch (error) {
      client.release();
      throw error;
    }
  });

  return clientPromise;
}
