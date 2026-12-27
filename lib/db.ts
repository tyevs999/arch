import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "prompt-architect.db");

// Ensure data dir exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  initSchema(_db);
  return _db;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

function initSchema(db: Database.Database) {
  db.exec(`
    -- Saved project configs
    CREATE TABLE IF NOT EXISTS projects (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      description TEXT,
      framework   TEXT,
      styling     TEXT,
      backend     TEXT,
      deploy      TEXT,
      features    TEXT    DEFAULT '[]',   -- JSON array
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now'))
    );

    -- Prompt templates (pre-built stacks users can load)
    CREATE TABLE IF NOT EXISTS prompt_templates (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      description TEXT,
      category    TEXT,          -- e.g. 'saas', 'ecommerce', 'blog', 'api'
      framework   TEXT,
      styling     TEXT,
      backend     TEXT,
      deploy      TEXT,
      features    TEXT DEFAULT '[]',
      tags        TEXT DEFAULT '[]',
      use_count   INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Suggestion bank shown in the AI chat
    CREATE TABLE IF NOT EXISTS suggestions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      label       TEXT NOT NULL,
      prompt_text TEXT NOT NULL,
      category    TEXT,          -- 'architecture', 'auth', 'db', 'deploy', 'perf', 'dx', 'security'
      frameworks  TEXT DEFAULT '[]',   -- JSON: which frameworks this applies to, [] = all
      use_count   INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Chat history per project
    CREATE TABLE IF NOT EXISTS chat_messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id  INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      session_id  TEXT NOT NULL,
      role        TEXT NOT NULL CHECK(role IN ('user','assistant')),
      content     TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Stack package recommendations
    CREATE TABLE IF NOT EXISTS package_recommendations (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      description TEXT,
      category    TEXT,          -- 'auth', 'db', 'ui', 'testing', 'state', 'forms', 'api', 'util'
      frameworks  TEXT DEFAULT '[]',
      npm_url     TEXT,
      weekly_downloads INTEGER,
      stars       INTEGER,
      recommended_with TEXT DEFAULT '[]'  -- JSON: other package names that pair well
    );

    -- Saved prompts with identity + versioning
    -- parent_id = NULL means it is a base prompt
    -- parent_id = N means it is a customized fork of prompt N
    CREATE TABLE IF NOT EXISTS saved_prompts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_id   INTEGER REFERENCES saved_prompts(id) ON DELETE SET NULL,
      title       TEXT    NOT NULL,
      description TEXT,
      body        TEXT    NOT NULL,   -- the full generated prompt text
      framework   TEXT,
      styling     TEXT,
      backend     TEXT,
      deploy      TEXT,
      features    TEXT    DEFAULT '[]',
      tags        TEXT    DEFAULT '[]',
      is_pinned   INTEGER DEFAULT 0,
      use_count   INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now'))
    );

    -- Seed flag
    CREATE TABLE IF NOT EXISTS meta (
      key   TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Only seed once
  const seeded = db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get() as { value: string } | undefined;
  if (!seeded) {
    seed(db);
    db.prepare("INSERT INTO meta (key, value) VALUES ('seeded', 'true')").run();
  }
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

function seed(db: Database.Database) {
  // ── Prompt Templates ──────────────────────────────────────────────────────
  const templates = [
    {
      name: "SaaS Starter",
      description: "Multi-tenant SaaS with auth, billing, and dashboard",
      category: "saas",
      framework: "Next.js",
      styling: "Tailwind CSS",
      backend: "Next.js API Routes",
      deploy: "Vercel",
      features: JSON.stringify(["Authentication", "Database / ORM", "Dark mode", "Testing (Vitest / Jest)", "CI/CD pipeline"]),
      tags: JSON.stringify(["saas", "auth", "billing", "dashboard"]),
    },
    {
      name: "E-commerce Store",
      description: "Full-stack storefront with cart, checkout, and inventory",
      category: "ecommerce",
      framework: "Next.js",
      styling: "Tailwind CSS",
      backend: "Next.js API Routes",
      deploy: "Vercel",
      features: JSON.stringify(["Authentication", "Database / ORM", "File uploads", "Dark mode"]),
      tags: JSON.stringify(["ecommerce", "stripe", "cart", "inventory"]),
    },
    {
      name: "Blog / Content Site",
      description: "MDX-powered blog with RSS, SEO, and CMS integration",
      category: "blog",
      framework: "Astro",
      styling: "Tailwind CSS",
      backend: "None (frontend only)",
      deploy: "Netlify",
      features: JSON.stringify(["Dark mode", "Internationalization (i18n)"]),
      tags: JSON.stringify(["blog", "mdx", "seo", "cms"]),
    },
    {
      name: "REST API Backend",
      description: "Typed REST API with auth, rate limiting, and OpenAPI docs",
      category: "api",
      framework: "Vite + React",
      styling: "CSS Modules",
      backend: "Express",
      deploy: "Railway",
      features: JSON.stringify(["Authentication", "Database / ORM", "Testing (Vitest / Jest)", "Docker setup", "CI/CD pipeline"]),
      tags: JSON.stringify(["api", "rest", "openapi", "express"]),
    },
    {
      name: "Real-time Dashboard",
      description: "Live data dashboard with websockets and charts",
      category: "dashboard",
      framework: "Next.js",
      styling: "Tailwind CSS",
      backend: "Next.js API Routes",
      deploy: "Vercel",
      features: JSON.stringify(["Authentication", "Database / ORM", "Dark mode", "Testing (Vitest / Jest)"]),
      tags: JSON.stringify(["dashboard", "realtime", "charts", "websockets"]),
    },
    {
      name: "Mobile-First PWA",
      description: "Offline-capable PWA with push notifications",
      category: "pwa",
      framework: "Next.js",
      styling: "Tailwind CSS",
      backend: "Next.js API Routes",
      deploy: "Vercel",
      features: JSON.stringify(["PWA support", "Authentication", "Dark mode", "Internationalization (i18n)"]),
      tags: JSON.stringify(["pwa", "mobile", "offline", "push-notifications"]),
    },
    {
      name: "Python API + React",
      description: "FastAPI backend with React frontend, JWT auth, SQLAlchemy",
      category: "fullstack",
      framework: "Vite + React",
      styling: "Tailwind CSS",
      backend: "FastAPI",
      deploy: "Railway",
      features: JSON.stringify(["Authentication", "Database / ORM", "Docker setup", "Testing (Vitest / Jest)", "CI/CD pipeline"]),
      tags: JSON.stringify(["python", "fastapi", "react", "sqlalchemy"]),
    },
    {
      name: "Design System + Storybook",
      description: "Component library with Storybook, a11y tests, and npm publish",
      category: "library",
      framework: "Vite + React",
      styling: "CSS Modules",
      backend: "None (frontend only)",
      deploy: "Netlify",
      features: JSON.stringify(["Storybook", "Testing (Vitest / Jest)", "CI/CD pipeline"]),
      tags: JSON.stringify(["design-system", "storybook", "components", "library"]),
    },
    {
      name: "Remix Full Stack",
      description: "Remix with nested routes, loaders, and Prisma",
      category: "fullstack",
      framework: "Remix",
      styling: "Tailwind CSS",
      backend: "None (frontend only)",
      deploy: "Vercel",
      features: JSON.stringify(["Authentication", "Database / ORM", "Dark mode", "Testing (Vitest / Jest)"]),
      tags: JSON.stringify(["remix", "loaders", "actions", "fullstack"]),
    },
    {
      name: "Nuxt 3 Universal App",
      description: "SSR/SSG hybrid Nuxt app with Pinia and auto-imports",
      category: "universal",
      framework: "Nuxt",
      styling: "Tailwind CSS",
      backend: "None (frontend only)",
      deploy: "Vercel",
      features: JSON.stringify(["Authentication", "Dark mode", "Internationalization (i18n)", "PWA support"]),
      tags: JSON.stringify(["nuxt", "vue", "ssr", "pinia"]),
    },
  ];

  const insertTemplate = db.prepare(`
    INSERT INTO prompt_templates (name, description, category, framework, styling, backend, deploy, features, tags)
    VALUES (@name, @description, @category, @framework, @styling, @backend, @deploy, @features, @tags)
  `);
  for (const t of templates) insertTemplate.run(t);

  // ── Suggestions ───────────────────────────────────────────────────────────
  const suggestions = [
    // Architecture
    { label: "🔍 Review my prompt", prompt_text: "Review my current project prompt and suggest concrete improvements.", category: "architecture", frameworks: "[]" },
    { label: "🏗️ Folder structure", prompt_text: "What folder structure do you recommend for my stack? Show me a tree.", category: "architecture", frameworks: "[]" },
    { label: "⚡ App vs Pages Router?", prompt_text: "Should I use App Router or Pages Router for my Next.js project? Give me a verdict.", category: "architecture", frameworks: JSON.stringify(["Next.js"]) },
    { label: "🔄 Monorepo worth it?", prompt_text: "Should I set this up as a monorepo? What are the trade-offs for my stack?", category: "architecture", frameworks: "[]" },
    { label: "🧩 Micro-frontends?", prompt_text: "Does my project need micro-frontends? When does it make sense?", category: "architecture", frameworks: "[]" },
    { label: "📐 Server vs client components", prompt_text: "How should I split server and client components in my Next.js project?", category: "architecture", frameworks: JSON.stringify(["Next.js"]) },
    // Auth
    { label: "🔐 Best auth library?", prompt_text: "What is the best authentication library for my stack? Compare the top options.", category: "auth", frameworks: "[]" },
    { label: "🔑 OAuth providers", prompt_text: "How do I add Google, GitHub, and Discord OAuth to my stack?", category: "auth", frameworks: "[]" },
    { label: "🛡️ JWT vs sessions?", prompt_text: "Should I use JWT or server sessions for auth in my project?", category: "auth", frameworks: "[]" },
    { label: "👤 Role-based access", prompt_text: "How do I implement role-based access control (RBAC) in my stack?", category: "auth", frameworks: "[]" },
    // Database
    { label: "🗄️ Which database?", prompt_text: "What database should I use for my project? Compare PostgreSQL, MySQL, SQLite, and MongoDB for my use case.", category: "db", frameworks: "[]" },
    { label: "📦 ORM comparison", prompt_text: "Compare Prisma, Drizzle, and TypeORM for my stack. Which should I pick?", category: "db", frameworks: "[]" },
    { label: "🔁 DB migrations strategy", prompt_text: "What is the best database migration strategy for my stack in production?", category: "db", frameworks: "[]" },
    { label: "⚡ Query performance", prompt_text: "What are the top query performance tips I should follow for my database setup?", category: "db", frameworks: "[]" },
    { label: "🏷️ Supabase vs Firebase", prompt_text: "Should I use Supabase or Firebase as my backend? Compare them for my use case.", category: "db", frameworks: "[]" },
    // Deploy
    { label: "🚀 Deployment tips", prompt_text: "What are the most important deployment best practices for my stack?", category: "deploy", frameworks: "[]" },
    { label: "🌍 Edge vs serverless?", prompt_text: "Should I use edge functions or serverless functions for my Next.js API routes?", category: "deploy", frameworks: JSON.stringify(["Next.js"]) },
    { label: "🐳 Docker setup", prompt_text: "Write a production-ready Dockerfile and docker-compose.yml for my stack.", category: "deploy", frameworks: "[]" },
    { label: "🔄 CI/CD pipeline", prompt_text: "Design a CI/CD pipeline with GitHub Actions for my stack. Include lint, test, and deploy steps.", category: "deploy", frameworks: "[]" },
    { label: "📊 Monitoring setup", prompt_text: "What monitoring and observability tools should I add to my production stack?", category: "deploy", frameworks: "[]" },
    // Performance
    { label: "⚡ Performance checklist", prompt_text: "Give me a performance checklist for my stack. What are the highest-impact wins?", category: "perf", frameworks: "[]" },
    { label: "🖼️ Image optimization", prompt_text: "How should I handle image optimization in my project?", category: "perf", frameworks: "[]" },
    { label: "📦 Bundle size tips", prompt_text: "How do I reduce bundle size in my project? What are the common culprits?", category: "perf", frameworks: "[]" },
    { label: "🗂️ Caching strategy", prompt_text: "What caching strategy should I use for my stack? Cover both client and server.", category: "perf", frameworks: "[]" },
    // DX
    { label: "🧪 Testing strategy", prompt_text: "What testing strategy should I use for my project? Cover unit, integration, and e2e.", category: "dx", frameworks: "[]" },
    { label: "📦 Recommended packages", prompt_text: "What are the must-have npm packages for my stack? List them with one-line descriptions.", category: "dx", frameworks: "[]" },
    { label: "🎨 Component library?", prompt_text: "Should I use a component library or build my own? Compare shadcn/ui, Radix, MUI, and Mantine for my stack.", category: "dx", frameworks: "[]" },
    { label: "📝 Code style setup", prompt_text: "Set up ESLint, Prettier, and Husky with the best config for my stack.", category: "dx", frameworks: "[]" },
    { label: "🔁 State management", prompt_text: "What state management solution should I use? Compare Zustand, Jotai, Redux Toolkit, and React Query for my project.", category: "dx", frameworks: "[]" },
    { label: "📋 Forms & validation", prompt_text: "What is the best form and validation library for my stack? Compare React Hook Form + Zod vs Formik vs TanStack Form.", category: "dx", frameworks: "[]" },
    // Security
    { label: "🛡️ Security checklist", prompt_text: "Give me a security checklist for my stack. What are the most common vulnerabilities I should address?", category: "security", frameworks: "[]" },
    { label: "🔒 Env var management", prompt_text: "How should I manage environment variables and secrets in my project?", category: "security", frameworks: "[]" },
    { label: "🚦 Rate limiting", prompt_text: "How do I add rate limiting to my API routes?", category: "security", frameworks: "[]" },
    { label: "🔐 CORS config", prompt_text: "How should I configure CORS for my stack?", category: "security", frameworks: "[]" },
  ];

  const insertSuggestion = db.prepare(`
    INSERT INTO suggestions (label, prompt_text, category, frameworks)
    VALUES (@label, @prompt_text, @category, @frameworks)
  `);
  for (const s of suggestions) insertSuggestion.run(s);

  // ── Package Recommendations ───────────────────────────────────────────────
  const packages = [
    { name: "next-auth", description: "Authentication for Next.js", category: "auth", frameworks: JSON.stringify(["Next.js"]), npm_url: "https://www.npmjs.com/package/next-auth", stars: 24000, recommended_with: JSON.stringify(["prisma", "@prisma/client"]) },
    { name: "lucia", description: "Lightweight auth library for any framework", category: "auth", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/lucia", stars: 9000, recommended_with: JSON.stringify([]) },
    { name: "prisma", description: "Next-gen ORM for Node.js and TypeScript", category: "db", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/prisma", stars: 39000, recommended_with: JSON.stringify(["@prisma/client"]) },
    { name: "drizzle-orm", description: "Lightweight TypeScript ORM", category: "db", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/drizzle-orm", stars: 23000, recommended_with: JSON.stringify(["drizzle-kit"]) },
    { name: "zod", description: "TypeScript-first schema validation", category: "util", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/zod", stars: 32000, recommended_with: JSON.stringify(["react-hook-form"]) },
    { name: "react-hook-form", description: "Performant forms with easy validation", category: "forms", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/react-hook-form", stars: 40000, recommended_with: JSON.stringify(["zod", "@hookform/resolvers"]) },
    { name: "zustand", description: "Minimal state management for React", category: "state", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/zustand", stars: 46000, recommended_with: JSON.stringify([]) },
    { name: "@tanstack/react-query", description: "Async state management for data fetching", category: "state", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/@tanstack/react-query", stars: 42000, recommended_with: JSON.stringify(["axios"]) },
    { name: "shadcn/ui", description: "Copy-paste component library built on Radix", category: "ui", frameworks: JSON.stringify(["Next.js", "Vite + React"]), npm_url: "https://ui.shadcn.com", stars: 72000, recommended_with: JSON.stringify(["tailwindcss", "radix-ui"]) },
    { name: "vitest", description: "Blazing-fast unit testing framework", category: "testing", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/vitest", stars: 13000, recommended_with: JSON.stringify(["@testing-library/react"]) },
    { name: "playwright", description: "End-to-end testing for web apps", category: "testing", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/playwright", stars: 65000, recommended_with: JSON.stringify([]) },
    { name: "axios", description: "Promise-based HTTP client", category: "api", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/axios", stars: 104000, recommended_with: JSON.stringify(["@tanstack/react-query"]) },
    { name: "date-fns", description: "Modern JavaScript date utility library", category: "util", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/date-fns", stars: 34000, recommended_with: JSON.stringify([]) },
    { name: "clsx", description: "Utility for constructing className strings", category: "util", frameworks: JSON.stringify([]), npm_url: "https://www.npmjs.com/package/clsx", stars: 8000, recommended_with: JSON.stringify(["tailwind-merge"]) },
  ];

  const insertPkg = db.prepare(`
    INSERT INTO package_recommendations (name, description, category, frameworks, npm_url, stars, recommended_with)
    VALUES (@name, @description, @category, @frameworks, @npm_url, @stars, @recommended_with)
  `);
  for (const p of packages) insertPkg.run(p);
}

// ─── Query helpers ────────────────────────────────────────────────────────────

export function getTemplates() {
  return getDb().prepare("SELECT * FROM prompt_templates ORDER BY use_count DESC, id ASC").all();
}

export function getTemplate(id: number) {
  return getDb().prepare("SELECT * FROM prompt_templates WHERE id = ?").get(id);
}

export function getSuggestions(category?: string) {
  if (category) {
    return getDb().prepare("SELECT * FROM suggestions WHERE category = ? ORDER BY use_count DESC").all(category);
  }
  return getDb().prepare("SELECT * FROM suggestions ORDER BY category, use_count DESC").all();
}

export function incrementSuggestionUse(id: number) {
  getDb().prepare("UPDATE suggestions SET use_count = use_count + 1 WHERE id = ?").run(id);
}

export function saveProject(data: {
  name: string; description?: string; framework?: string; styling?: string;
  backend?: string; deploy?: string; features?: string[];
}) {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO projects (name, description, framework, styling, backend, deploy, features)
    VALUES (@name, @description, @framework, @styling, @backend, @deploy, @features)
  `).run({ ...data, features: JSON.stringify(data.features ?? []) });
  return result.lastInsertRowid;
}

export function getProjects() {
  return getDb().prepare("SELECT * FROM projects ORDER BY updated_at DESC").all();
}

export function saveChatMessage(sessionId: string, role: "user" | "assistant", content: string, projectId?: number) {
  getDb().prepare(`
    INSERT INTO chat_messages (session_id, role, content, project_id)
    VALUES (?, ?, ?, ?)
  `).run(sessionId, role, content, projectId ?? null);
}

export function getPackages(category?: string) {
  if (category) {
    return getDb().prepare("SELECT * FROM package_recommendations WHERE category = ? ORDER BY stars DESC").all(category);
  }
  return getDb().prepare("SELECT * FROM package_recommendations ORDER BY category, stars DESC").all();
}

// ─── Saved Prompts ────────────────────────────────────────────────────────────

export type SavedPrompt = {
  id: number;
  parent_id: number | null;
  title: string;
  description: string | null;
  body: string;
  framework: string | null;
  styling: string | null;
  backend: string | null;
  deploy: string | null;
  features: string;   // JSON
  tags: string;       // JSON
  is_pinned: number;
  use_count: number;
  created_at: string;
  updated_at: string;
};

export function getSavedPrompts() {
  return getDb()
    .prepare("SELECT * FROM saved_prompts ORDER BY is_pinned DESC, updated_at DESC")
    .all() as SavedPrompt[];
}

export function getSavedPrompt(id: number) {
  return getDb()
    .prepare("SELECT * FROM saved_prompts WHERE id = ?")
    .get(id) as SavedPrompt | undefined;
}

/** Returns all forks of a given base prompt */
export function getPromptVersions(parentId: number) {
  return getDb()
    .prepare("SELECT * FROM saved_prompts WHERE parent_id = ? ORDER BY created_at DESC")
    .all(parentId) as SavedPrompt[];
}

export function savePrompt(data: {
  title: string;
  body: string;
  description?: string;
  parent_id?: number | null;
  framework?: string;
  styling?: string;
  backend?: string;
  deploy?: string;
  features?: string[];
  tags?: string[];
}) {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO saved_prompts (title, description, body, parent_id, framework, styling, backend, deploy, features, tags)
    VALUES (@title, @description, @body, @parent_id, @framework, @styling, @backend, @deploy, @features, @tags)
  `).run({
    title: data.title,
    description: data.description ?? null,
    body: data.body,
    parent_id: data.parent_id ?? null,
    framework: data.framework ?? null,
    styling: data.styling ?? null,
    backend: data.backend ?? null,
    deploy: data.deploy ?? null,
    features: JSON.stringify(data.features ?? []),
    tags: JSON.stringify(data.tags ?? []),
  });
  return result.lastInsertRowid as number;
}

export function updatePrompt(id: number, data: { title?: string; body?: string; description?: string; tags?: string[] }) {
  const db = getDb();
  const existing = getSavedPrompt(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE saved_prompts
    SET title = @title, description = @description, body = @body, tags = @tags,
        updated_at = datetime('now'), use_count = use_count + 1
    WHERE id = @id
  `).run({
    id,
    title: data.title ?? existing.title,
    description: data.description ?? existing.description,
    body: data.body ?? existing.body,
    tags: JSON.stringify(data.tags ?? JSON.parse(existing.tags)),
  });
  return getSavedPrompt(id);
}

export function deletePrompt(id: number) {
  getDb().prepare("DELETE FROM saved_prompts WHERE id = ?").run(id);
}

export function togglePinPrompt(id: number) {
  getDb().prepare("UPDATE saved_prompts SET is_pinned = CASE WHEN is_pinned = 0 THEN 1 ELSE 0 END WHERE id = ?").run(id);
}

/** Fork: creates a new saved_prompt with parent_id pointing to the original */
export function forkPrompt(parentId: number, overrides: { title: string; body: string; description?: string }) {
  const parent = getSavedPrompt(parentId);
  if (!parent) return null;
  return savePrompt({
    title: overrides.title,
    body: overrides.body,
    description: overrides.description,
    parent_id: parentId,
    framework: parent.framework ?? undefined,
    styling: parent.styling ?? undefined,
    backend: parent.backend ?? undefined,
    deploy: parent.deploy ?? undefined,
    features: JSON.parse(parent.features),
  });
}
