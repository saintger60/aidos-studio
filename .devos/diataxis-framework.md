---
id: diataxis-framework
title: Diataxis Documentation Framework
triggers: [diataxis, documentation, tutorial, how-to, reference, explanation, docs framework]
domains: [documentation]
taskTypes: [docs]
weight: 5
---

# Diataxis Documentation Framework

## Problem: Documentation Fails When It Mixes Intents

Most project docs are a single `docs.md` or a sprawling wiki with no structure.
The reader never knows: "Am I learning? Am I doing a task? Am I looking up a
fact? Am I trying to understand why?" Each need has a different writing style,
and mixing them produces confusion.

Daniele Procida's **Diataxis** framework (diataxis.fr) separates documentation
into four quadrants on two axes: **acquisition vs application** and
**practical vs theoretical**.

## The Four Quadrants

### 1. Tutorials — Learning-Oriented
- For: beginners who want to learn by doing
- Goal: a successful first experience
- Style: concrete, step-by-step, no choices, no explanation
- Analogy: teaching a child to cook — follow the recipe, trust the teacher
- Example: "Build your first Todo app in 10 minutes"

### 2. How-to Guides — Task-Oriented
- For: users who already know the basics and have a goal
- Goal: solve a specific problem
- Style: practical, assumes competence, offers options
- Analogy: a recipe for an experienced cook
- Example: "How to configure OAuth with Google"

### 3. Reference — Information-Oriented
- For: users who need to look up technical facts
- Goal: accurate, complete, consistent description
- Style: dry, factual, exhaustive, no opinions
- Analogy: encyclopedia entry
- Example: "API endpoint `/users/:id` — parameters, response schema, errors"

### 4. Explanation — Understanding-Oriented
- For: users who want context, trade-offs, history
- Goal: clarify, illuminate, connect ideas
- Style: discursive, opinionated, theoretical
- Analogy: a podcast episode about why the system exists
- Example: "Why we chose event sourcing over CRUD"

## Why Separating Them Matters

A reader on a deadline does NOT want philosophy in reference docs. A beginner
does NOT want "just read the API reference". A senior engineer does NOT want a
tutorial when they need one fact. Mixing quadrants creates friction for every
reader.

## Anti-Patterns

- **Tutorial pretending to be reference** — too much background, not enough lookup
- **How-to pretending to be tutorial** — assumes knowledge the reader lacks
- **Reference with philosophy** — opinion blocks scanning
- **Explanation as how-to** — discursive prose hides the actual steps

## File Structure

```
docs/
  tutorials/        # Yeni kullanici icin ogrenme yolu
    01-install.md
    02-first-app.md
  how-to/           # Belirli gorevler icin pratik rehber
    configure-oauth.md
    deploy-to-aws.md
  reference/        # Teknik spesifikasyon, tam liste
    api/
    cli/
    config-options.md
  explanation/      # Neden? Trade-off'lar, tarih
    architecture-decisions/
    why-event-sourcing.md
```

## Writing Rules Per Quadrant

| Quadrant    | Tone       | Choices  | Completeness | Opinions |
|-------------|------------|----------|--------------|----------|
| Tutorial    | Friendly   | None     | Minimum      | No       |
| How-to      | Direct     | Few      | Task-scoped  | No       |
| Reference   | Neutral    | N/A      | Exhaustive   | No       |
| Explanation | Discursive | Many     | Thematic     | Yes      |

## Tools That Support Diataxis

- **MkDocs Material** — native four-section nav
- **Docusaurus** — categories map cleanly to quadrants
- **VitePress** — side nav per quadrant
- **Sphinx + Furo** — classic Python docs, Diataxis-friendly

## Migration Strategy

1. Audit existing docs — list every page
2. Tag each page with one quadrant (or mark as mixed)
3. Split mixed pages into their natural quadrants
4. Rewrite tone per quadrant
5. Add clear entry points on the landing page ("I want to learn / do / look up / understand")

## Wrong: Monolithic `docs.md`

```markdown
<!-- docs.md — herseyi icine tikmis, okuyucu kaybolur -->
# MyApp Documentation
## Installation
Run `npm install`. Also, here is our philosophy on package managers...
## API
The `/users` endpoint returns users. First, let me tell you a story about REST.
## Tutorial
If you're new, start here. Also here is the full config reference.
```

## Right: Four-Quadrant Structure

```markdown
<!-- docs/index.md — net giris noktalari -->
# MyApp Docs

- [Tutorials](./tutorials/) — New here? Start learning.
- [How-to Guides](./how-to/) — Need to solve a task?
- [Reference](./reference/) — Looking up a fact?
- [Explanation](./explanation/) — Want the why?
```

```markdown
<!-- docs/tutorials/01-first-app.md — sadece ogretici, opsiyon yok -->
# Your First App in 10 Minutes
1. Run `npx create-myapp hello`
2. Open `http://localhost:3000`
3. Edit `src/page.tsx` — save — see the change
Done. Next: [Tutorial 02](./02-data.md).
```

```markdown
<!-- docs/reference/api/users.md — kuru, eksiksiz, goruse yer yok -->
# GET /users/:id
**Params**: `id` (uuid, required)
**Response 200**: `{ id, email, createdAt }`
**Errors**: 404 if not found
```

## Link

- https://diataxis.fr — Daniele Procida, canonical reference

## Claude Kurallari

- Her yeni doc sayfasini DORT kvadrantdan birine yerlestir; karisik yazma
- Tutorial yazarken opsiyon verme, secim yapma — tek yol goster
- Reference dokumanlari felsefeden ari tut, tablo ve liste kullan
- Explanation dokumanlari gorusleri icerebilir, tutorial/reference icerebilmez
- Yeni projede `docs/` dizinini dort alt klasor olarak olustur (tutorials, how-to, reference, explanation)
- Landing page'de dort quadrant icin net giris noktalari (entry points) goster
- Mevcut doc'lari audit et, quadrant'a gore etiketle, karisik olanlari bol
- MkDocs Material veya Docusaurus sec — Diataxis'i native destekliyor
