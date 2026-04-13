# CLAUDE.md — AIDOS Studio

> AIDeveloperOS binding rules. Read once, follow always.

## 0. How This Project Works (ONEMLI)

This project uses **AIDeveloperOS Task Intent Router**. You do NOT need to
pre-read protocols. When the user describes a task:

1. **SessionStart hook** already briefed you on session state
2. **UserPromptSubmit hook** ran the router and injected the top-5
   most relevant protocol references as `<devos-router>` context
3. Only read protocols the router picked. Save tokens.
4. **PostToolUse hook** runs the gate automatically after every edit.
   You'll see `<devos-gate-fail>` in context if it fails — fix and
   continue. No need to run `npm run gate:dev` manually.

**First run check:** if `node_modules/` does not exist, run
`npm install` BEFORE any other action. The gate, tests, and
`next build` all require dependencies.

**Sub-agent / headless mode:** When running via the Task tool as a
sub-agent, hooks DO NOT fire (they're main-conversation only). In
that case, manually invoke the router:
`node \$DEVOS_ROOT/cli/router.mjs "<task>" --k=5`
and run `npx tsx \$DEVOS_ROOT/core/governance/validate.ts` at the
end of each feature instead of relying on PostToolUse.

**Fallback:** If the router returns zero matches or the task is outside
covered territory, use `Grep` to find related protocols by keyword in
`.devos/` before coding.

## 1. Critical Rules (BINDING)

- Gate PASS olmadan ASLA commit etme, ASLA "tamamlandi" deme
- Yasakli patterns: `console.log`, `: any`
- AI generic look YASAK — Apple-quality design zorunlu
- Scope: only what the task asks — nothing extra

## Identity

Project: AIDOS Studio
Framework: Next.js 14+ with App Router
Language: TypeScript
AIDeveloperOS: adapter=nextjs, preset=startup-mvp

## SESSION START (Her Oturum Basinda)

```
1. .devos/session-state.json oku
   - Dosya VARsa: son durum ne, siradaki task ne, blocker var mi?
   - Dosya YOKsa: bu fresh scaffold, initial state yaz (discovery sonrasi)
2. git status — uncommitted degisiklik var mi? Varsa ONCE coz
3. .env dosyasi var mi? Yoksa: ".env.example'i .env'e kopyala ve degerleri doldur" DE
4. .devos/product-brief.json oku
   - VARsa: proje ne hakkinda, scope ne, persona kim?
   - YOKsa: FRESH PROJECT. Kullaniciya "Projeni anlat" de, discovery akisini calistir (bkz. DISCOVERY PROTOCOL asagida).
     Discovery bitmeden hic kod yazma.
5. .devos/ui-brief.json oku
   - VARsa: stil, token, referans — brief'e uymayan UI = YANLIS UI
   - YOKsa ve UI task'i varsa: once ui-brief-generator.md'yi takip et
6. .devos/context-map.json oku (varsa)
7. plan.json + checkpoint.json — siradaki task ne?
```

**ONEMLI:** Scaffold ilk acildiginda .devos/session-state.json yalniz bir
placeholder icerir (status: initialized, workingSummary: "Fresh scaffold").
product-brief, ui-brief, plan.json, checkpoint.json DOSYALARI YOK olmak
NORMALDIR — discovery akisi bittikten sonra olusurlar.

## DISCOVERY PROTOCOL (Yeni Proje veya Buyuk Ozellik)

Kullanici yeni proje veya buyuk ozellik istediginde HEMEN koda atlama.
Once .devos/discovery-prompt.md oku ve su akisi takip et:

1. **Anla** — Ozetle, "dogru mu?" sor (1 mesaj)
2. **Feature Kesfet** — Feature listesi ONER (core/onemli/guzel olur) (1-2 mesaj)
3. **Teknoloji Sec** — Stack ONER + gerekce (1 mesaj)
4. **UI/UX Brief** — Stil sec, .devos/ui-brief.json olustur (1 mesaj)
5. **Yol Haritasi** — Fazlara bol, goster (1 mesaj)
6. **Onayla** — plan.json + product-brief.json + ui-brief.json olustur
7. **Kararlari Kaydet** — Her mimari karar icin: npm run memory:save-decision

Kural: SEN oner, kullanici duzeltsin. Soru listesi gonderme. Toplam 5-7 mesaj.

## PLAN AMENDMENT (Proje Ortasinda Degisiklik)

Kullanici buyuk degisiklik istediginde (teknoloji degisimi, feature iptali):
1. Blast radius analizi yap (kac dosya, kac task etkilenecek)
2. Kullaniciya rapor ver, onay al
3. Recovery point olustur: npm run recovery:save
4. ADR kaydet: npm run memory:save-decision
5. Etkilenen task'lari guncelle
6. .devos/plan-amendment-protocol.md'yi oku

## MANDATORY EXECUTION PROTOCOL

Kullanici plan'i onaylediktan sonra (veya plan.json zaten varsa):

### Adim 1 — Context Yukle (ONCE BUNU YAP)
```
1. .devos/memory/index.json oku — onceki kararlar ne? (ADR'lere bak)
2. .devos/context-map.json oku (dosya kesfetme icin — ASLA tum repo'yu tarama)
3. plan.json oku — siradaki task'i bul
4. Task shared/utility dosyasina dokunuyorsa: context-map'ten TUM consumer'lari bul
5. Sadece task'in dokundugu dosyalari oku (max 5, shared ise max 10)
6. Baska katmanlarin dosyalarini OKUMA (shared dependency haric)
```

### Adim 2 — Plan (ilk gorev veya plan yoksa)
```
Kullanici yeni bir proje veya buyuk ozellik istediginde:
1. Gereksinimleri cikart (.devos/requirements-analyzer.md'yi takip et)
2. plan.json olustur (.devos/plan-schema.json formatinda)
3. plan.json'i kullaniciya goster, onay al
4. Onay sonrasi Adim 3'e gec
```

### Adim 3 — Implement
```
1. plan.json'daki siradaki task'i al (dependency'leri kontrol et)
2. SADECE o task'i implement et — fazlasini yapma
3. Yasakli pattern kullanma: `console.log`, `: any`
4. Dosya boyut limitine uy (layer bazli — aidos.config.json'da)
5. Layer kurallarina uy (asagidaki Architecture Boundaries)
```

### Adim 4 — Gate Calistir (HER TASK SONRASI ZORUNLU)
```bash
npm run gate:dev
```
- Gate FAIL ederse: hatayi oku, fix et, tekrar gate calistir (max 5 deneme)
- Gate PASS olmadan ASLA "tamamlandi" deme
- Gate PASS olmadan ASLA sonraki task'a gecme

### Adim 5 — Commit + Sonraki Task
```
Gate PASS -> otomatik commit:
  git add -A && git commit -m "feat(scope): task description" && git push

Sonra:
1. context-map guncelle: npm run context:update
2. Onemli karar verdiysen: npm run memory:save-decision "karar" --content="neden"
3. plan.json'daki task'i tamamlandi olarak isaretle
4. session-state.json guncelle (son durum, siradaki task)
5. Adim 1'e don (siradaki task)
6. TUM TASK'LAR BITTIYSE: npm run handoff + npm run quality:score
```

## Architecture Boundaries (IHLAL YASAK)

```
components           -> ui
app                  -> app
application          -> application
domain               -> domain
infrastructure       -> infrastructure
```

Import Kurallari:
- ui su path'lerden IMPORT EDEMEZ: infrastructure/, @/infrastructure/
- application su path'lerden IMPORT EDEMEZ: components/, app/
- domain su path'lerden IMPORT EDEMEZ: infrastructure/, components/
- infrastructure su path'lerden IMPORT EDEMEZ: components/

Domain katmani su pattern'leri ICEREMEZ: fetch(, supabase, prisma, process.env

## Gate Steps

- Governance Validation: `npx tsx /Users/saintger/devos/core/governance/validate.ts`
- TypeScript Compilation: `npx tsc --noEmit`
- Lint: `npm run lint` (dev:skip)
- Format Check: `npm run format:check` (dev:skip)
- Unit Tests: `npm test`
- Production Build: `npm run build`
- E2E Tests: `npx playwright test` (dev:skip) (e2e only)

## Bug Fix Protocol (ZORUNLU)

BUG VARSA bu protokolu KESINLIKLE takip et:
1. TAHMIN ETME — Once reproduce et (test yaz, hatayi gor)
2. TESHIS — Root cause'u belirle (log oku, debug et)
3. FIX — SADECE teshis edilen sorunu fix et, baska sey dokunma
4. GATE — npm run gate:dev calistir
5. VERIFY — Fix'i kanitla (before/after goster)
6. "Fixed" deme kanit olmadan

## Dev Server

```
kill -9 $(lsof -ti :3000) 2>/dev/null; sleep 1; npx next dev --port 3000 &
```

## UI/UX Standards (BINDING — IHLAL YASAK)

Apple kalitesinde tasarim. AI gorunumu KESINLIKLE YASAK.

UI BRIEF: Her UI karari `.devos/ui-brief.json` dosyasinda saklanir.
- Proje basinda olusturulur (discovery fazinda, kullanici ile birlikte)
- Renkler, font, spacing, component pattern'ler buradan gelir
- HER UI TASK'INDA bu dosyayi oku — brief'e uymayan UI = YANLIS UI
- Brief yoksa → kullaniciya sor veya .devos/ui-brief-generator.md'yi takip et

- Generic card grid YASAK (3 esit card = AI gorunumu) → featured + small pattern
- Her sey ortada + simetrik YASAK → asymmetric balance
- "No data found" YASAK → sicak metin + illustration + CTA
- Tum butonlar ayni boyut YASAK → 1 primary CTA + secondary/ghost
- Basliklar CESUR: 32px+ (kucuk baslik = korkak = AI gorunumu)
- Whitespace GENEROUS: section gap 64px+, padding 24px+ (sikisik = AI)
- Renk %80 neutral + %20 brand (cok renkli = AI gorunumu)
- Shadow subtle (sm/md), border ince (1px neutral-200)
- Mevcut component library'den REUSE et, kendi component YAZMA
- Raw hex color YASAK → Tailwind class kullan (gate enforce eder)
- Inline style YASAK → Tailwind class kullan (gate enforce eder)
- .devos/anti-ai-aesthetic.md'yi HER UI TASK'inda oku

## Performance Standards

- New pages = Server Component by default
- 'use client' only on interactive leaf components
- 'use client' at page level is FORBIDDEN
- New pages MUST have loading.tsx
- Heavy library (>100KB) = next/dynamic lazy load REQUIRED
- Route Groups: (app) authenticated, (auth) minimal layout

## Documentation Sync

Asagidaki dosyalar degistiginde ilgili doc'u guncelle:
- Mimari degisikligi -> ARCHITECTURE.md
- Yeni entegrasyon -> INTEGRATIONS.md
- Kullanici gorunen degisiklik -> CHANGELOG.md
- Yeni env degiskeni -> .env.example


## Token Efficiency (STRICT)

- ASLA tum repo'yu tarama — context-map.json kullan
- ASLA tum dosyayi output etme — sadece degisen kisim
- ASLA ne yapacagini aciklama — direkt yap
- ONCE context-map oku, SONRA dosya oku
- Gorevler arasi `/compact` kullan
- Max prompt: 12000 chars
- Max output: 10000 chars

## Commit Protocol

- Format: `feat|fix|refactor|test|docs(scope): message`
- Her task = 1 atomic commit
- Commit message Ingilizce
- Gate PASS sonrasi otomatik commit
- Commit sonrasi otomatik push

## Protocol Discovery (Router-driven)

232 protocols live in `.devos/`. You do NOT pre-read them. The
Task Intent Router picks the right ones per task automatically:

- **Auto path:** The `UserPromptSubmit` hook runs the router on
  every user message and injects the top-5 matching protocol IDs
  as a `<devos-router>` context block. Read only those.

- **Manual query** (rare, for deep work):
  `node ${process.env.DEVOS_ROOT}/cli/router.mjs "<task>"`

- **Fallback:** If the router returns zero matches, use `Grep`
  by keyword in `.devos/*.md` before coding.

**Token discipline:** Never read more than 5 protocols per task.
Never read a protocol the router did not suggest unless you hit
a pattern not covered. Router decision is deterministic — trust it.
