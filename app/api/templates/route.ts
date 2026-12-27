import { NextResponse } from "next/server";
import { getTemplates } from "@/lib/db";

export async function GET() {
  return NextResponse.json(getTemplates());
}
