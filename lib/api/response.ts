import { NextResponse } from "next/server";

export function json(data: unknown, init?: number | ResponseInit) {
  return NextResponse.json(data, init);
}

export function error(message: string, status = 400) {
  return json({ error: message }, { status });
}
