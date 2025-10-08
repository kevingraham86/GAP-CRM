const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "DATABASE_URL",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET"
] as const;

type EnvKey = (typeof required)[number];

export function getEnv(): Record<EnvKey, string> {
  const entries = required.map((key) => {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing environment variable: ${key}`);
    }
    return [key, value] as const;
  });

  return Object.fromEntries(entries) as Record<EnvKey, string>;
}
