import { NextRequest, NextResponse } from "next/server";
import { getSuggestions, incrementSuggestionUse } from "@/lib/db";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") ?? undefined;
  const rows = getSuggestions(category);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const { id } = await req.json();
  if (id) incrementSuggestionUse(id);
  return NextResponse.json({ ok: true });
}
