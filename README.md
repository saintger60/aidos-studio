<p align="center">
  <img src="docs/assets/banner.svg" alt="DevOS Studio" width="100%"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/framework-Next.js%2014%2B%20with%20App%20Router-22d3ee?style=flat-square" alt="Next.js 14+ with App Router"/>
  <img src="https://img.shields.io/badge/adapter-nextjs-a78bfa?style=flat-square" alt="nextjs"/>
  <img src="https://img.shields.io/badge/preset-startup-mvp-f0abfc?style=flat-square" alt="startup-mvp"/>
  <img src="https://img.shields.io/badge/powered%20by-DevOS-22d3ee?style=flat-square" alt="Powered by DevOS"/>
</p>

<p align="center">
  <strong>DevOS Studio — powered by DevOS</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#development">Development</a> ·
  <a href="#deployment">Deployment</a> ·
  <a href="#contributing">Contributing</a>
</p>

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Copy env and fill in values
cp .env.example .env

# 3. Start the dev server
npm run dev

# 4. Run the DevOS gate (before every commit)
npm run gate:dev
```

## Stack

- **Framework:** Next.js 14+ with App Router
- **Language:** TypeScript
- **Platforms:** `web`
- **DevOS preset:** `startup-mvp`

## Architecture

<p align="center">
  <img src="docs/assets/architecture.svg" alt="DevOS Studio architecture" width="100%"/>
</p>

This project follows **Clean / Hexagonal architecture** with strict layer
boundaries enforced by the DevOS governance gate:

```
presentation  → application  → domain  → infrastructure
(UI, routing)   (use cases)    (models)   (DB, external I/O)
```

Layer rules are declared in `devos.config.json` and validated by
`npm run gate:dev` on every edit. **Import violations are blocked at
commit time.**

```mermaid
flowchart LR
    A[Presentation] --> B[Application]
    B --> C[Domain]
    D[Infrastructure] --> C
    B --> D
    C -.no deps.-> C

    style A fill:#0f172a,stroke:#22d3ee,color:#f8fafc
    style B fill:#1e1b4b,stroke:#a78bfa,color:#f8fafc
    style C fill:#2e1065,stroke:#f0abfc,color:#f8fafc
    style D fill:#0f172a,stroke:#22d3ee,color:#f8fafc
```

## Development

### Running tests

```bash
npm test                # full suite
npm run gate:dev        # governance gate (fast)
npm run gate            # governance gate (full, runs build + unit)
```

### Commit flow

Every commit goes through the DevOS pipeline:

1. **DevOS gate** (37 checks: architecture, security, accessibility, AST)
2. **TypeScript compile** (no emit)
3. **Unit tests**
4. **Production build**

If any step fails, the commit is blocked. Fix and retry.

### Using Claude Code

This project is DevOS-enabled. When you open it in Claude Code:

1. `SessionStart` hook briefs Claude on session state automatically
2. `UserPromptSubmit` hook runs the DevOS task router and injects the top-5 most relevant protocols per task
3. `PostToolUse` hook runs the gate silently after every file edit

**You never manually run the gate or tell Claude which protocol to use.** Just describe what you want in plain language.

Example:

```
> add a rate-limited login endpoint with zod validation
```

Claude reads only `runtime-validation`, `authentication-protocol`, `rate-limiting`, and `abuse-prevention` (selected automatically) and writes the feature. Gate runs after every edit.

## Deployment

Deploy to Vercel, Netlify, or Cloudflare Pages. A GitHub Actions workflow in `.github/workflows/` runs the CI suite on every push.

```bash
npm run build          # production build
npm start              # serve production build
```

## Project structure

```
devos-studio/
├── app/              # routes, layouts, pages (Presentation)
├── components/       # reusable UI components (Presentation)
├── application/      # services, use cases (Application)
├── domain/           # entities, value objects, Zod schemas (Domain)
├── infrastructure/   # DB, auth, external API (Infrastructure)
├── lib/              # env, utils
├── __tests__/        # unit + integration tests
├── .devos/           # 232 DevOS protocols (router-accessible)
├── .claude/          # Claude Code hooks + settings
├── devos.config.json # DevOS governance config
├── plan.json         # project roadmap (task DAG)
└── CLAUDE.md         # AI agent instructions
```

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the full guide.

Short version:

1. Create a branch: `git checkout -b feat/TICKET-short-description`
2. Write code — Claude Code follows DevOS protocols automatically
3. Gate passes automatically via PostToolUse hook
4. Open a PR (max 400 lines)
5. CI runs the full suite on Node 20 + 22

## License

Version 0.1.0 · Private repository

Built with [DevOS](https://github.com/saintger60/DeveloperOS) — the AI Developer Operating System.
