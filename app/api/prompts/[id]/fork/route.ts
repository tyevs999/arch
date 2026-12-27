import { NextRequest, NextResponse } from "next/server";
import { forkPrompt } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

// POST /api/prompts/:id/fork — create a customized version of a saved prompt
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { title, body, description } = await req.json();

  if (!title || !body) {
    return NextResponse.json({ error: "title and body are required" }, { status: 400 });
  }

  const newId = forkPrompt(Number(id), { title, body, description });
  if (!newId) return NextResponse.json({ error: "Parent not found" }, { status: 404 });
  return NextResponse.json({ id: newId }, { status: 201 });
}
