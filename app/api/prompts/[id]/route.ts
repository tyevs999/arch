import { NextRequest, NextResponse } from "next/server";
import {
  getSavedPrompt,
  getPromptVersions,
  updatePrompt,
  deletePrompt,
  togglePinPrompt,
} from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

// GET /api/prompts/:id — get a prompt + its forks
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const prompt = getSavedPrompt(Number(id));
  if (!prompt) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const versions = getPromptVersions(Number(id));
  return NextResponse.json({ ...prompt, versions });
}

// PATCH /api/prompts/:id — update title, body, description, tags
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const data = await req.json();
  const updated = updatePrompt(Number(id), data);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

// DELETE /api/prompts/:id
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  deletePrompt(Number(id));
  return NextResponse.json({ ok: true });
}

// PUT /api/prompts/:id/pin is handled below, but pin toggle via PATCH action
export async function PUT(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  togglePinPrompt(Number(id));
  return NextResponse.json({ ok: true });
}
