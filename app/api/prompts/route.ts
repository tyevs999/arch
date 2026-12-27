import { NextRequest, NextResponse } from "next/server";
import { getSavedPrompts, savePrompt } from "@/lib/db";

// GET /api/prompts — list all saved prompts
export async function GET() {
  return NextResponse.json(getSavedPrompts());
}

// POST /api/prompts — save a new prompt (base or fork)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, promptBody, description, parent_id, framework, styling, backend, deploy, features, tags } = body;

  if (!title || !promptBody) {
    return NextResponse.json({ error: "title and promptBody are required" }, { status: 400 });
  }

  const id = savePrompt({ title, body: promptBody, description, parent_id, framework, styling, backend, deploy, features, tags });
  return NextResponse.json({ id }, { status: 201 });
}
