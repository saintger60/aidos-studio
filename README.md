<p align="center">
  <img src="docs/assets/banner.svg" alt="AIDOS Studio" width="100%"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-early--preview-f59e0b?style=flat-square" alt="Early preview"/>
  <img src="https://img.shields.io/badge/framework-Next.js%2014-22d3ee?style=flat-square" alt="Next.js 14"/>
  <img src="https://img.shields.io/badge/preset-startup--mvp-a78bfa?style=flat-square" alt="startup-mvp"/>
  <img src="https://img.shields.io/badge/powered%20by-AIDeveloperOS-f0abfc?style=flat-square" alt="Powered by AIDeveloperOS"/>
  <img src="https://img.shields.io/badge/license-MIT-22d3ee?style=flat-square" alt="MIT License"/>
</p>

<p align="center">
  <strong>The command center for AI-driven development.</strong><br/>
  One window. Every project. Every metric. One sentence, and AIDeveloperOS does the rest.
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#nasıl-kullanılır">Nasıl kullanılır</a> ·
  <a href="#mimari">Mimari</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

---

## Ne bu?

**AIDOS Studio** bir AI geliştirici paneli. [AIDeveloperOS](https://github.com/saintger60/AIDeveloperOS) çekirdeği üzerine masaüstü uygulama katmanı — bütün AIDeveloperOS-yönetilen projelerin tek pencerede listelendiği, sağlık metrikleri, migration progress'i, gerçek zamanlı gate durumu ve en kritik: **⌘K tek cümle input → AIDeveloperOS gerisini hallediyor**.

### Fikir

Developer terminal açıp `aidos init`, `aidos-adopt`, `aidos-migrate` gibi komutları ezberlemek zorunda kalmıyor. Bunun yerine:

1. Studio'yu açar
2. Tüm projelerini card grid olarak görür
3. Bir projeye tıklar: gate durumu, migration task'ları, metric trends
4. **⌘K** basıp serbestçe yazar:
   - *"ben bir proje başlatmak istiyorum"*
   - *"arabulucu'da kaç critical violation kaldı?"*
   - *"aidos-migrate MIG.8'i çalıştır"*
5. Studio'nun intent classifier'ı niyeti çözer ve doğru akışa yönlendirir

Hepsi **lokal çalışır**. Internet yok, telemetry yok, upload yok.

---

## Install

### Ön-gereksinimler

| Araç | Minimum | Kontrol |
|------|---------|---------|
| Node.js | 20+ | `node --version` |
| npm | 10+ | `npm --version` |
| Git | 2.35+ | `git --version` |
| AIDeveloperOS CLI | latest | `aidos --version` |

### Adım 1 — AIDeveloperOS CLI yükle

AIDOS Studio çekirdeğe bağlanır. Önce core'u kur:

```bash
gh repo clone saintger60/AIDeveloperOS ~/devos && ~/devos/install.sh
```

Detay: [AIDeveloperOS README](https://github.com/saintger60/AIDeveloperOS#install-one-liner)

### Adım 2 — AIDOS Studio kur

```bash
git clone <this-repo-url> ~/devos-studio
cd ~/devos-studio
npm install
```

### Adım 3 — Geliştirme modu

```bash
npm run dev
```

Browser → [http://localhost:4747](http://localhost:4747) → dashboard açılır.

> Port `4747` sabit (AIDeveloperOS daemon port convention). `3000` kullanıyorsan çakışmaz.
> Farklı port istersen: `npm run dev:default` veya `next dev -p <port>`.

### Adım 4 — Production build

```bash
npm run build
npm start
```

### (Opsiyonel) Native masaüstü app — Tauri

Phase 2'de Tauri wrapper eklenecek. O zamana kadar web olarak çalışır. Rust kurulu olması gerekir:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
source "$HOME/.cargo/env"
```

Sonra (Phase 2):

```bash
npm run tauri:dev     # native pencere
npm run tauri:build   # .dmg / .exe / .AppImage
```

---

## Nasıl kullanılır

### Ana ekran — Dashboard

Tüm AIDeveloperOS-yönetilen projeler card olarak listelenir. Her kart:

- **Proje adı + framework**
- **Health status** (healthy / warning / critical / unknown)
- **Violation sayısı** (severity breakdown)
- **Migration progress bar** (varsa)
- **Son commit zamanı**
- **Uncommitted changes** göstergesi

### ⌘K — Command Palette

Her yerden `Cmd+K` (macOS) veya `Ctrl+K` (Windows/Linux).

**Anladığı intent'ler:**

| Yazdığın | Intent | Yapacağı |
|----------|--------|----------|
| "ben bir proje başlatmak istiyorum" | `new_project` | Scaffold wizard |
| "mevcut projemi adopt et" | `adopt_existing` | Directory picker |
| "arabulucu'yu aç" | `open_project` | Project detail |
| "gate çalıştır" | `run_gate` | validate.ts tetikle |
| "sıradaki migration task" | `run_migrate` | Next batch |
| "metrikleri göster" | `query_metrics` | Dashboard |
| "yardım" | `help` | Help page |

Classifier **deterministik** (Turkish + English keyword matcher, zero LLM cost). Phase 2'de Claude API fallback eklenecek düşük confidence için.

### Project detail

Bir karta tıklanınca: stack breakdown, gate status, violation severity, migration progress, git activity, protocol usage telemetry.

---

## Mimari

```
┌─────────────────────────────────────────────────────┐
│               AIDOS Studio (Next.js 14)             │
│   app/       → Dashboard, project detail, wizards   │
│   components/  → ProjectCard, CommandPalette, UI    │
│   domain/    → Project model (Zod-validated)        │
│   application/ → listProjects, findProject         │
│   app/api/intent  → deterministic classifier       │
│   app/api/project → AIDeveloperOS CLI spawners (Phase 1.5) │
└─────────────────────────────────────────────────────┘
                        ↕
┌─────────────────────────────────────────────────────┐
│                  AIDeveloperOS Core                         │
│   cli/init.mjs · router.mjs · validate.ts           │
│   core/governance · core/planning · 232 protocols   │
└─────────────────────────────────────────────────────┘
                        ↕
┌─────────────────────────────────────────────────────┐
│              Your projects (filesystem)             │
│   ~/Documents/arabulucu/   (adopted)                │
│   ~/Documents/my-saas/     (scaffolded)             │
└─────────────────────────────────────────────────────┘
```

### Data flow

1. **List projects** → filesystem scan (`~/Documents/**/aidos.config.json`)
2. **Read gate** → `validate.ts` per project, parse output
3. **Read plan** → `plan.json` for migration progress
4. **Execute actions** → spawn `aidos-adopt`, `aidos-migrate`, `aidos-wizard`

Tüm I/O **lokal**. Hiçbir remote API yok. Studio kendi makinesindeki AIDeveloperOS'u opere eder.

---

## Tech stack

- **Next.js 14** (App Router, Server Components)
- **React 18** + **TypeScript 5** (strict, `noUncheckedIndexedAccess`)
- **Tailwind CSS** + 3-level design tokens
- **Zod** (runtime validation at every boundary)
- **Radix UI** (primitive components — Phase 1.5)
- **xterm.js** (embedded terminal — Phase 2)
- **AIDeveloperOS governance** — 37 gate checks, 3 Claude Code hooks

---

## Proje yapısı

```
devos-studio/
├── app/
│   ├── (app)/
│   │   ├── dashboard/      # Main project grid
│   │   ├── project/[id]/   # Project detail
│   │   ├── new/            # Scaffold wizard
│   │   ├── adopt/          # Adopt existing
│   │   └── settings/       # Preferences
│   ├── (auth)/             # Login (Phase 3)
│   └── api/
│       ├── intent/         # Command palette classifier ✓
│       ├── project/        # CRUD over AIDeveloperOS projects (Phase 1.5)
│       └── health/
├── components/
│   ├── project-card.tsx
│   ├── command-palette.tsx
│   ├── studio-header.tsx
│   ├── theme-toggle.tsx
│   └── progress-bar.tsx
├── application/services/project-service.ts
├── domain/models/project.ts     # Zod-validated Project
├── infrastructure/{api,db,auth}/
├── lib/env.ts                   # Zod env
├── __tests__/
├── .aidos/                      # 232 AIDeveloperOS protocols
├── .claude/                     # Claude Code hooks + settings
└── aidos.config.json
```

---

## Roadmap

### ✅ Phase 1 — MLP (bu commit)
- [x] Scaffold with AIDeveloperOS nextjs adapter
- [x] Dashboard grid + project cards
- [x] Command palette (⌘K) with deterministic intent classifier
- [x] Dark mode toggle
- [x] Gate baseline PASS (0 violations)

### 🚧 Phase 1.5 — Real data
- [ ] Filesystem scanner for `~/Documents/**/aidos.config.json`
- [ ] Live gate execution per card
- [ ] `plan.json` parsing for migration progress
- [ ] Git activity via `simple-git`
- [ ] Project detail page tabs

### 🧪 Phase 2 — Tauri desktop wrapper
- [ ] `npm run tauri:dev` native window
- [ ] Tray icon + quick actions
- [ ] Auto-updater
- [ ] macOS / Windows / Linux builds

### ✨ Phase 2.5 — Advanced
- [ ] Embedded terminal (xterm.js + node-pty)
- [ ] Claude API classifier fallback
- [ ] Telemetry dashboard
- [ ] Live migration runner

### 🌐 Phase 3 — Cloud companion
- [ ] Supabase auth
- [ ] Cross-device sync
- [ ] Team dashboard ($19/ay)

### 🏢 Phase 4 — Enterprise
- [ ] On-premise deployment
- [ ] SCIM / SAML SSO
- [ ] Private adapter marketplace

---

## AIDeveloperOS ile yönetilmek

Bu proje kendisi AIDeveloperOS ile yönetilir:

- **232 protocol** `.aidos/` altında — router otomatik seçer
- **37 gate check** her Edit sonrası otomatik (PostToolUse hook)
- **3 Claude Code hook** — SessionStart briefing + UserPromptSubmit router + PostToolUse gate
- **plan.json** — feature roadmap + migration tasks

Her commit gate'den geçmek zorunda. Mevcut durum: **`GOVERNANCE: PASS (0 violations)`**.

---

## Contributing

```bash
git checkout -b feat/<topic>
# Claude Code aç — hooks otomatik fire eder
# Task'ini yaz, router protocol seçer, gate otomatik doğrular
npm run gate:dev     # manuel gate
npm run build        # production build check
git add -A && git commit -m "feat(scope): desc"
```

Protected files (issue aç):
- `aidos.config.json` — governance config
- `.aidos/` — protocol library
- `CLAUDE.md` — AI instructions

---

## License

[MIT](LICENSE) © 2026 AIDeveloperOS Contributors.

---

> **"AIDeveloperOS ile yapılan ilk proje AIDOS Studio'dur."**
