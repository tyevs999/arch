import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

export async function POST(req: Request) {
  const { messages, systemPrompt } = await req.json();

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "OPENAI_API_KEY is not set." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const openai = createOpenAI({ apiKey });

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: systemPrompt || `You are a helpful web development assistant.
Your job is to help developers plan and refine their project setup.
You can suggest tech stacks, explain trade-offs, review prompts, and answer
any web development question. Be concise and practical.`,
    messages,
  });

  return result.toTextStreamResponse();
}
