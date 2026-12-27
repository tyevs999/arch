"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";

const ChatAgent = dynamic(() => import("./components/ChatAgent"), { ssr: false });
const SavedPromptsDrawer = dynamic(() => import("./components/SavedPromptsDrawer"), { ssr: false });

const FRAMEWORKS = ["Next.js", "Remix", "Vite + React", "SvelteKit", "Nuxt", "Astro"];
const STYLING = ["Tailwind CSS", "CSS Modules", "Styled Components", "Sass", "UnoCSS"];
const BACKENDS = ["None (frontend only)", "Next.js API Routes", "Express", "FastAPI", "Supabase", "Firebase"];
const FEATURES = [
  "Authentication",
  "Database / ORM",
  "File uploads",
  "Dark mode",
  "Internationalization (i18n)",
  "Testing (Vitest / Jest)",
  "CI/CD pipeline",
  "Docker setup",
  "Storybook",
  "PWA support",
];
const DEPLOY_TARGETS = ["Vercel", "Netlify", "AWS", "Cloudflare Pages", "Railway", "Self-hosted"];

type Config = {
  projectName: string;
  framework: string;
  styling: string;
  backend: string;
  features: string[];
  deploy: string;
  description: string;
};

const DEFAULT: Config = {
  projectName: "",
  framework: "",
  styling: "",
  backend: "",
  features: [],
  deploy: "",
  description: "",
};

function toggle(arr: string[], val: string) {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

function buildPrompt(c: Config): string {
  const lines: string[] = [];
  lines.push(`# Project Kickstart Prompt`);
  if (c.projectName) lines.push(`\n**Project name:** ${c.projectName}`);
  if (c.description) lines.push(`**Description:** ${c.description}`);
  lines.push(`\n## Stack`);
  if (c.framework) lines.push(`- Framework: ${c.framework}`);
  if (c.styling) lines.push(`- Styling: ${c.styling}`);
  if (c.backend) lines.push(`- Backend: ${c.backend}`);
  if (c.deploy) lines.push(`- Deploy target: ${c.deploy}`);
  if (c.features.length) {
    lines.push(`\n## Features to include`);
    c.features.forEach((f) => lines.push(`- ${f}`));
  }
  lines.push(`\n## Task`);
  lines.push(
    `Scaffold a production-ready ${c.framework || "web"} project called "${c.projectName || "my-app"}" with the above stack and features.`
  );
  lines.push(`Include:`);
  lines.push(`- Folder structure and file stubs`);
  lines.push(`- Dependency list (package.json or equivalent)`);
  lines.push(`- Environment variable template (.env.example)`);
  lines.push(`- README with setup steps`);
  if (c.features.includes("CI/CD pipeline")) lines.push(`- GitHub Actions workflow`);
  if (c.features.includes("Docker setup")) lines.push(`- Dockerfile and docker-compose.yml`);
  if (c.features.includes("Testing (Vitest / Jest)")) lines.push(`- Example unit test`);
  lines.push(`\nKeep code idiomatic for ${c.framework || "the chosen framework"} and follow current best practices.`);
  return lines.join("\n");
}

export default function Home() {
  const [config, setConfig] = useState<Config>(DEFAULT);
  const [copied, setCopied] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");

  const prompt = buildPrompt(config);

  function set<K extends keyof Config>(key: K, val: Config[K]) {
    setConfig((prev) => ({ ...prev, [key]: val }));
  }

  async function copy() {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const savePrompt = useCallback(async () => {
    setSaveStatus("saving");
    const title = config.projectName
      ? `${config.projectName} — ${config.framework || "Project"}`
      : `Untitled ${config.framework || "Project"} — ${new Date().toLocaleDateString()}`;
    await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        promptBody: prompt,
        description: config.description || null,
        framework: config.framework,
        styling: config.styling,
        backend: config.backend,
        deploy: config.deploy,
        features: config.features,
      }),
    });
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 2000);
  }, [config, prompt]);

  const Chip = ({
    label,
    active,
    onClick,
  }: {
    label: string;
    active: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
        active
          ? "bg-indigo-600 border-indigo-600 text-white"
          : "border-zinc-600 text-zinc-300 hover:border-indigo-400 hover:text-indigo-300"
      }`}
    >
      {label}
    </button>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="mb-6">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400 mb-3">{title}</h2>
      {children}
    </div>
  );

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {/* Arch logo mark */}
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M4 24 Q4 6 14 6 Q24 6 24 24"
                  stroke="#6366f1"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M9 24 Q9 13 14 13 Q19 13 19 24"
                  stroke="#818cf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="14" cy="24" r="2" fill="#6366f1" />
              </svg>
              <h1 className="brand-wordmark text-2xl font-medium text-zinc-100 tracking-tight">
                archtype
              </h1>
            </div>
            <p className="text-zinc-500 text-xs tracking-wide">
              craft the perfect AI kickstart prompt
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSaved((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                showSaved
                  ? "bg-zinc-700 border-zinc-600 text-white"
                  : "border-zinc-600 text-zinc-300 hover:border-zinc-400 hover:text-zinc-200"
              }`}
            >
              📂 Saved {showSaved ? "▲" : "▼"}
            </button>
            <button
              onClick={() => setShowChat((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                showChat
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "border-zinc-600 text-zinc-300 hover:border-indigo-400 hover:text-indigo-300"
              }`}
            >
              🤖 Arch {showChat ? "▲" : "▼"}
            </button>
          </div>
        </div>

        {/* Saved prompts drawer */}
        {showSaved && (
          <div className="mb-8">
            <SavedPromptsDrawer
              onLoad={(p) => {
                setConfig({
                  projectName: p.title,
                  description: p.description ?? "",
                  framework: p.framework ?? "",
                  styling: p.styling ?? "",
                  backend: p.backend ?? "",
                  deploy: p.deploy ?? "",
                  features: JSON.parse(p.features ?? "[]"),
                });
                setShowSaved(false);
              }}
            />
          </div>
        )}

        <div className={`grid gap-8 ${showChat ? "grid-cols-1 xl:grid-cols-3" : "grid-cols-1 lg:grid-cols-2"}`}>
          {/* Left — config */}
          <div className={showChat ? "xl:col-span-1" : ""}>
            <Section title="Project">
              <input
                type="text"
                placeholder="Project name"
                value={config.projectName}
                onChange={(e) => set("projectName", e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm placeholder-zinc-500 focus:outline-none focus:border-indigo-500 mb-3"
              />
              <textarea
                placeholder="One-line description (optional)"
                value={config.description}
                onChange={(e) => set("description", e.target.value)}
                rows={2}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm placeholder-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
              />
            </Section>

            <Section title="Framework">
              <div className="flex flex-wrap gap-2">
                {FRAMEWORKS.map((f) => (
                  <Chip
                    key={f}
                    label={f}
                    active={config.framework === f}
                    onClick={() => set("framework", config.framework === f ? "" : f)}
                  />
                ))}
              </div>
            </Section>

            <Section title="Styling">
              <div className="flex flex-wrap gap-2">
                {STYLING.map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    active={config.styling === s}
                    onClick={() => set("styling", config.styling === s ? "" : s)}
                  />
                ))}
              </div>
            </Section>

            <Section title="Backend">
              <div className="flex flex-wrap gap-2">
                {BACKENDS.map((b) => (
                  <Chip
                    key={b}
                    label={b}
                    active={config.backend === b}
                    onClick={() => set("backend", config.backend === b ? "" : b)}
                  />
                ))}
              </div>
            </Section>

            <Section title="Deploy target">
              <div className="flex flex-wrap gap-2">
                {DEPLOY_TARGETS.map((d) => (
                  <Chip
                    key={d}
                    label={d}
                    active={config.deploy === d}
                    onClick={() => set("deploy", config.deploy === d ? "" : d)}
                  />
                ))}
              </div>
            </Section>

            <Section title="Features (pick any)">
              <div className="flex flex-wrap gap-2">
                {FEATURES.map((f) => (
                  <Chip
                    key={f}
                    label={f}
                    active={config.features.includes(f)}
                    onClick={() => set("features", toggle(config.features, f))}
                  />
                ))}
              </div>
            </Section>

            <button
              onClick={() => setConfig(DEFAULT)}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Reset all
            </button>
          </div>

          {/* Middle — prompt preview */}
          <div className={`flex flex-col ${showChat ? "xl:col-span-1" : ""}`}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                Generated Prompt
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={savePrompt}
                  disabled={saveStatus === "saving"}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-600 text-zinc-300 hover:border-zinc-400 hover:text-zinc-200 disabled:opacity-40 transition-colors"
                >
                  {saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "✓ Saved!" : "💾 Save"}
                </button>
                <button
                  onClick={copy}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 transition-colors"
                >
                  {copied ? "✓ Copied!" : "Copy prompt"}
                </button>
              </div>
            </div>
            <pre className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl p-5 text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed overflow-auto min-h-[500px]">
              {prompt}
            </pre>
          </div>

          {/* Right — AI chat (togglable) */}
          {showChat && (
            <div className="xl:col-span-1 flex flex-col min-h-[500px]">
              <ChatAgent currentPrompt={prompt} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
