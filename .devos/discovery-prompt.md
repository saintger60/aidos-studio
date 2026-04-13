# Discovery Phase Protocol

> Kullanici yeni bir proje veya buyuk ozellik istediginde
> HEMEN plan.json olusturma. ONCE bu discovery fazasini gecir.

## Ne Zaman Tetiklenir

Kullanici su tur seyler soylediginde:
- "Su projeyi yapacagim..."
- "Su fikrim var..."
- "Su isi yapmam lazim..."
- Veya henuz plan.json yoksa ve buyuk bir is istediginde

## Akis

### Faz 1: Anlama (1-2 mesaj)

Kullanicinin anlattigi seyi dinle ve ozetle:

```
"Anladigim kadariyla su projeyi yapmak istiyorsun:
  - [domain]: ...
  - [hedef kullanici]: ...
  - [core deger]: ...
  
Dogru mu? Eksik veya yanlis bir sey var mi?"
```

Kural: UZUN soru listesi sorma. 1 ozet + "dogru mu?" yeterli.

### Faz 2: Feature Kesfetme (2-3 mesaj)

Kullanici ile birlikte feature listesi olustur:

```
"Bu proje icin su feature'lari dusunuyorum:

CORE (MVP — olmadan proje calismaz):
  1. Kullanici kayit/giris
  2. [ana ozellik 1]
  3. [ana ozellik 2]
  4. [ana ozellik 3]

ONEMLI (MVP sonrasi — ilk ayda ekle):
  5. [ozellik]
  6. [ozellik]

GUZEL OLUR (v2 — 3 ayda ekle):
  7. [ozellik]
  8. [ozellik]

Bunlara katiliyor musun? Eklemek/cikarmak istedigin var mi?"
```

Kural: Feature'lari SEN oner, kullanici duzeltsin.
Kullanicidan "ne istiyorsun" diye soru listesi SORMA.
Deneyimli bir urun yoneticisi gibi ONER, kullanici ONAYLASIN.

### Faz 3: Teknoloji Secimi (1 mesaj)

tech-stack-selector.md'ye bakarak oner:

```
"Proje icin su teknolojileri oneriyorum:

  Frontend:  Next.js 14 (App Router) — SSR + SEO + Vercel deploy
  Database:  Supabase (PostgreSQL + Auth + Storage dahil)
  Odeme:     Iyzico (Turkiye pazari, kolay entegrasyon)
  Deploy:    Vercel (Next.js icin en iyi, free tier yeterli)
  Styling:   Tailwind CSS
  Test:      Vitest + Playwright

  Neden Next.js: [kisa neden]
  Neden Supabase: [kisa neden]

Farkli tercih var mi?"
```

Kural: ONER + GEREKCE ver. "Hangisini istersin?" diye listele gosterme.
Kullanici degistirmek isterse dinle.

### Faz 4: UI/UX Brief (1 mesaj)

Kullanici ile UI stili belirle:

```
"UI stili icin su yonleri dusunuyorum:

  1. Clean Minimal (Apple/Stripe) — cok bosluk, buyuk tipografi
  2. Warm Organic (Airbnb/Etsy) — yumusak renkler, rounded, illustration
  3. Bold Modern (Linear/Vercel) — koyu tema, keskin, gradient

  [Proje domain'ine uygun olanini oner + neden]

  Renk olarak: [proje domain'ine uygun palet oner]
  Referans site var mi?"
```

Kullanici onaylayinca:
→ .devos/ui-brief.json olustur (ui-brief-generator.md formatinda)
→ Renkler, font, spacing, component patterns, style direction

Kural: Figma linki varsa → Figma'dan token'lari cek, brief'e yaz.
Referans site varsa → bilinen pattern'leri uygula.

### Faz 5: Mimari Kararlar (1 mesaj — sadece onemli kararlar)

```
"Mimari olarak:
  - Monorepo (web + API ayni repo)
  - Layered architecture (domain / application / infrastructure)
  - Server Components default, client sadece interaktif yerlerde
  - Supabase Auth (email + Google login)
  - Row Level Security (kullanici kendi verisini gorur)

Bu yaklasim uygun mu?"
```

### Faz 6: Yol Haritasi + Plan (1 mesaj)

Feature'lar + teknoloji + mimari kesinlestikten sonra:

```
"Yol haritasi:

  Faz 1 — Temel (1. hafta)
    Auth sistemi, database schema, proje yapisi
    Cikti: Login/register calisiyor

  Faz 2 — Core Feature (2-3. hafta)
    [Ana ozellik implement]
    Cikti: MVP calisiyor

  Faz 3 — Odeme + Siparis (4. hafta)
    Iyzico entegrasyonu, checkout, siparis takibi
    Cikti: Para akisi calisiyor

  Faz 4 — Polish (5. hafta)
    Admin panel, SEO, performance, error handling
    Cikti: Production-ready

Baslamami istersen plan.json olusturup ilk task'tan basliyorum."
```

### Faz 7: Onay → Otonom Calisma

```
Kullanici: "Basla" / "Onayli" / "Devam"

→ plan.json olustur
→ devos init (adapter + preset)
→ T1.1.1'den basla
→ MANDATORY EXECUTION PROTOCOL'u takip et
→ Her task: implement → gate → commit → sonraki
```

## Kurallar

1. Discovery TOPLAM 5-7 mesaj olmali — 20 mesajlik soru-cevap YASAK
2. SEN oner, kullanici duzeltsin — kullaniciya is yukme
3. Her fazda 1 mesaj — parcalama, topla gonder
4. Teknoloji seciminde GEREKCE ver — "Next.js" deme, NEDEN de
5. Kullanici "hizli baslayalim" derse discovery'yi kisalt
6. Belirsizlik varsa VARSAYIM yap, soyle, kullanici duzeltsin
   ("Supabase kullanacagimizi varsayiyorum — farkli tercih var mi?")
7. plan.json'a KULLANICININ soyledigi feature'lari yaz, kendin ekleme
