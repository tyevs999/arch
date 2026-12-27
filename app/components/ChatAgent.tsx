"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import AvatarBot from "./AvatarBot";

type Message = { id: string; role: "user" | "assistant"; content: string };

type Props = { currentPrompt: string };

function uid() {
  return Math.random().toString(36).slice(2);
}

export default function ChatAgent({ currentPrompt }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const send = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;
      const userMsg: Message = { id: uid(), role: "user", content: text };
      const assistantId = uid();
      setMessages((prev) => [...prev, userMsg, { id: assistantId, role: "assistant", content: "" }]);
      setInput("");
      setIsLoading(true);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, userMsg].map(({ role, content }) => ({ role, content })),
            systemPrompt: `You are Arch, an expert web development architect assistant built into Archtype — a tool that helps developers craft the perfect AI kickstart prompt for their projects.
The user is currently building this project kickstart prompt:

---
${currentPrompt}
---

Help them refine it, suggest improvements, explain trade-offs, or answer any web development questions.
Your name is Arch. Be concise, practical, and confident. Use markdown for code or lists when helpful.`,
          }),
          signal: ctrl.signal,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Request failed" }));
          throw new Error(err.error || "Request failed");
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Plain text stream — append chunks directly
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + buffer } : m
            )
          );
          buffer = "";
        }
      } catch (err: unknown) {
        if ((err as Error).name === "AbortError") return;
        const msg = err instanceof Error ? err.message : "Something went wrong.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: `⚠️ ${msg}` } : m
          )
        );
      } finally {
        setIsLoading(false);
        abortRef.current = null;
      }
    },
    [messages, isLoading, currentPrompt]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    send(input);
  }

  const SUGGESTIONS = [
    { label: "🔍 Review my prompt", text: "Review my current prompt and suggest improvements." },
    { label: "⚡ App vs Pages Router?", text: "Should I use App Router or Pages Router for my project?" },
    { label: "🔐 Best auth library?", text: "What's the best authentication library for my stack?" },
    { label: "🗄️ Which database?", text: "What database should I use for my project?" },
    { label: "🚀 Deployment tips", text: "What are the best practices for deploying my stack?" },
    { label: "🧪 Testing strategy", text: "What testing strategy should I use for my project?" },
    { label: "📦 Recommended packages", text: "What are the must-have npm packages for my stack?" },
    { label: "🏗️ Folder structure", text: "What folder structure do you recommend for my project?" },
  ];

  return (
    <div className="flex flex-col h-full border border-zinc-700 rounded-xl overflow-hidden bg-zinc-900">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-700 bg-zinc-800/50">
        <AvatarBot isThinking={isLoading} size={40} />
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-zinc-200 leading-tight">Arch</span>
          <span className="text-xs text-zinc-500 leading-tight">
            {isLoading ? "Thinking…" : "your stack advisor"}
          </span>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => {
              abortRef.current?.abort();
              setMessages([]);
              setIsLoading(false);
            }}
            className="ml-auto text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[260px] max-h-[380px]">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-8 gap-2">
            <p className="text-zinc-500 text-sm">Pick a suggestion or ask Arch anything.</p>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`flex items-end gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            {m.role === "assistant" && (
              <AvatarBot isThinking={isLoading && m.content === ""} size={28} />
            )}
            <div
              className={`max-w-[80%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-800 text-zinc-200 border border-zinc-700"
              }`}
            >
              {m.content || (
                <span className="flex gap-1 py-0.5">
                  <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </span>
              )}
            </div>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Suggestion buttons */}
      <div className="px-3 pt-2 pb-1 border-t border-zinc-700/50 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.label}
            onClick={() => send(s.text)}
            disabled={isLoading}
            className="text-xs px-2.5 py-1 rounded-full border border-zinc-600 text-zinc-300 hover:border-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 px-3 py-3 border-t border-zinc-700 bg-zinc-800/30">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Arch about your stack…"
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm font-medium"
        >
          Send
        </button>
      </form>
    </div>
  );
}
