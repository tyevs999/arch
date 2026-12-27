"use client";

import { useEffect, useState, useCallback } from "react";

type SavedPrompt = {
  id: number;
  parent_id: number | null;
  title: string;
  description: string | null;
  body: string;
  framework: string | null;
  styling: string | null;
  backend: string | null;
  deploy: string | null;
  features: string;
  tags: string;
  is_pinned: number;
  use_count: number;
  created_at: string;
  updated_at: string;
};

type Props = {
  onLoad: (p: SavedPrompt) => void;
};

export default function SavedPromptsDrawer({ onLoad }: Props) {
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [forkingId, setForkingId] = useState<number | null>(null);
  const [forkTitle, setForkTitle] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [versions, setVersions] = useState<Record<number, SavedPrompt[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/prompts");
    const data = await res.json();
    setPrompts(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function deletePrompt(id: number) {
    await fetch(`/api/prompts/${id}`, { method: "DELETE" });
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  }

  async function pinPrompt(id: number) {
    await fetch(`/api/prompts/${id}`, { method: "PUT" });
    load();
  }

  async function fork(parentId: number) {
    const parent = prompts.find((p) => p.id === parentId);
    if (!parent || !forkTitle.trim()) return;
    await fetch(`/api/prompts/${parentId}/fork`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: forkTitle, body: parent.body, description: `Fork of: ${parent.title}` }),
    });
    setForkingId(null);
    setForkTitle("");
    load();
  }

  async function loadVersions(id: number) {
    if (expandedId === id) { setExpandedId(null); return; }
    const res = await fetch(`/api/prompts/${id}`);
    const data = await res.json();
    setVersions((prev) => ({ ...prev, [id]: data.versions ?? [] }));
    setExpandedId(id);
  }

  const basePrompts = prompts.filter((p) => p.parent_id === null);
  const forkMap = prompts.reduce<Record<number, number>>((acc, p) => {
    if (p.parent_id) acc[p.parent_id] = (acc[p.parent_id] ?? 0) + 1;
    return acc;
  }, {});

  if (loading) {
    return <div className="text-zinc-500 text-sm py-4 text-center">Loading saved prompts…</div>;
  }

  if (basePrompts.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-8 text-center">
        <p className="text-zinc-400 text-sm">No saved prompts yet.</p>
        <p className="text-zinc-600 text-xs mt-1">Click 💾 Save above to save your current prompt.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-900 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-700 bg-zinc-800/50 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
          Saved Prompts ({basePrompts.length})
        </span>
      </div>
      <div className="divide-y divide-zinc-800">
        {basePrompts.map((p) => (
          <div key={p.id}>
            <div className="flex items-start gap-3 px-4 py-3 hover:bg-zinc-800/30 transition-colors">
              {/* Pin */}
              <button
                onClick={() => pinPrompt(p.id)}
                title={p.is_pinned ? "Unpin" : "Pin"}
                className={`mt-0.5 text-sm flex-shrink-0 ${p.is_pinned ? "text-yellow-400" : "text-zinc-600 hover:text-zinc-400"}`}
              >
                {p.is_pinned ? "📌" : "📍"}
              </button>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-zinc-200 truncate">{p.title}</span>
                  {p.framework && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-indigo-900/50 text-indigo-300 border border-indigo-700/50">
                      {p.framework}
                    </span>
                  )}
                  {forkMap[p.id] && (
                    <span className="text-xs text-zinc-500">{forkMap[p.id]} fork{forkMap[p.id] > 1 ? "s" : ""}</span>
                  )}
                </div>
                {p.description && (
                  <p className="text-xs text-zinc-500 mt-0.5 truncate">{p.description}</p>
                )}
                <p className="text-xs text-zinc-600 mt-0.5">
                  {new Date(p.created_at).toLocaleDateString()}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {forkMap[p.id] > 0 && (
                  <button
                    onClick={() => loadVersions(p.id)}
                    className="text-xs px-2 py-1 rounded border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors"
                  >
                    {expandedId === p.id ? "▲" : `▼ ${forkMap[p.id]}`}
                  </button>
                )}
                <button
                  onClick={() => { setForkingId(p.id); setForkTitle(`${p.title} (custom)`); }}
                  className="text-xs px-2 py-1 rounded border border-zinc-700 text-zinc-400 hover:text-indigo-300 hover:border-indigo-600 transition-colors"
                  title="Create a customized fork"
                >
                  🔀 Fork
                </button>
                <button
                  onClick={() => onLoad(p)}
                  className="text-xs px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 transition-colors"
                >
                  Load
                </button>
                <button
                  onClick={() => deletePrompt(p.id)}
                  className="text-xs px-2 py-1 rounded text-zinc-600 hover:text-red-400 transition-colors"
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Inline fork input */}
            {forkingId === p.id && (
              <div className="px-4 pb-3 flex gap-2 items-center bg-zinc-800/20">
                <span className="text-xs text-zinc-500 flex-shrink-0">Fork name:</span>
                <input
                  autoFocus
                  value={forkTitle}
                  onChange={(e) => setForkTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") fork(p.id); if (e.key === "Escape") setForkingId(null); }}
                  className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
                />
                <button onClick={() => fork(p.id)} className="text-xs px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white transition-colors">Save fork</button>
                <button onClick={() => setForkingId(null)} className="text-xs text-zinc-500 hover:text-zinc-300">Cancel</button>
              </div>
            )}

            {/* Fork list */}
            {expandedId === p.id && versions[p.id]?.length > 0 && (
              <div className="bg-zinc-950/50 border-t border-zinc-800">
                {versions[p.id].map((fork) => (
                  <div key={fork.id} className="flex items-center gap-3 px-8 py-2 hover:bg-zinc-800/20 transition-colors">
                    <span className="text-xs text-zinc-500">↳</span>
                    <span className="text-xs text-zinc-300 flex-1 truncate">{fork.title}</span>
                    <span className="text-xs text-zinc-600">{new Date(fork.created_at).toLocaleDateString()}</span>
                    <button onClick={() => onLoad(fork)} className="text-xs px-2 py-0.5 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 transition-colors">Load</button>
                    <button onClick={() => deletePrompt(fork.id)} className="text-xs text-zinc-600 hover:text-red-400 transition-colors">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
