---
id: anti-ai-aesthetic
title: Anti-AI Aesthetic Protocol
triggers: [aesthetic, design quality, ui polish, apple design, anti-ai, generic design, visual quality, tasarim]
domains: [design, frontend]
taskTypes: [design, feature]
weight: 8
---

# Anti-AI Aesthetic Protocol

> AI-generated UI YASAK. Apple kalitesinde, insan eli degmis gibi gorunmeli.

## AI Tarafindan Yapilmis Gibi Gorunen Seyler (YASAK)

### 1. Generic Card Grid
```
YASAK:
  3 esit card, ayni boyut, ayni renk, ayni padding
  Her card'da icon + title + description + button
  → Bu AI'in en sevdigi layout. KULLANMA.

BUNUN YERINE:
  Farkli boyutlarda kartlar (masonry veya featured + small)
  Bazi kartlarda gorsel, bazlarinda yok
  Hiyerarsi: bir oge ONE CIKSIN, digerleri destek olsun
```

### 2. Hep Ayni Mavi Buton
```
YASAK:
  Her CTA butonu bg-blue-600, rounded-md, text-white
  → "AI template" gorunumu.

BUNUN YERINE:
  Primary action: bold, dikkat cekici (projenin brand rengi)
  Secondary action: subtle (outline veya ghost)
  Destructive: kirmizi ama sakin (bg-red-50 + text-red-600)
  Hierarchy: sayfada TEK bir prominent CTA olsun
```

### 3. Bos Sayfalarda "No Data Found"
```
YASAK:
  Ortada kucuk icon + "No items found" + mavi buton
  → Her AI araci bunu uretir.

BUNUN YERINE:
  Illustration (veya karakterli icon)
  Sicak metin: "Henuz urun eklemediniz" (not "No products found")
  Yardimci aciklama: "Ilk urunuzu ekleyerek maginazinizi hayata gecirin"
  Buyuk, davetkar CTA
  Etrafinda bosluk (claustrophobic olmamali)
```

### 4. Generic Hero Section
```
YASAK:
  Gradient arka plan + ortada "Welcome to AppName" + CTA
  → Tum AI landing page'leri boyle.

BUNUN YERINE:
  Content-specific hero (ne yapilabilecegini GOSTER)
  Gercek data veya ornek gosterim
  Value proposition 1 cumlede (jargon yok)
```

### 5. Symmetric Layouts
```
YASAK:
  Her sey tam ortada, esit kenarlar, simetrik grid
  → AI'in varsayilan tercihi.

BUNUN YERINE:
  Asymmetric balance (Apple.com gibi)
  Cesur bosluklar (daha az icerik, daha fazla nefes)
  Grid break'ler (monotonlugu kirmak icin)
```

### 6. Stock Icon Dusmanligi
```
YASAK:
  Her item'in yaninda ayni boyut, ayni renk renkli circle icon
  → "AI dashboard" gorunumu.

BUNUN YERINE:
  Icon sadece anlam katiyorsa kullan
  Farkli boyutlarda, anlamli yerlerde
  Gereksiz icon = goruntu kirliligi
```

## Apple Design Principles (UYULMASI ZORUNLU)

### 1. Clarity
```
- Her element bir amaca hizmet eder
- Gereksiz dekorasyon YOK
- Metin okunaklı (16px min body, 1.5 line-height)
- Hiyerarsi net: neye bakacagini BIL
```

### 2. Deference
```
- UI icerige hizmet eder (icerigin onunde degil)
- Subtle UI: ince borderlar, hafif golgeler
- Icerik ONE CIKMALI, UI arkada kalmali
- Full-bleed gorseller (kenar boslugu yok — cesur)
```

### 3. Depth
```
- Subtle shadow (gercek derinlik hissi)
- Glassmorphism (backdrop-blur + transparency — OLCULERI kullan)
- Layer hierarchy: background → content → modal → toast
- Hover'da hafif yukselen efekt (shadow artisi)
```

### 4. Typography as Design
```
- BUYUK basliklar (32-48px) — cesur ol
- Ince body text (16px, font-light veya regular)
- Kontrast olustur: buyuk + kucuk, bold + light
- Tracking: baslikta tight (-0.02em), body'de normal
- SF Pro / Inter / system-ui (Apple hissi)
```

### 5. Whitespace is Feature
```
- Daha az icerik, daha fazla bosluk
- Section arasi: 80-120px (korkmadan bosluk birak)
- Card icinde: generous padding (24-32px)
- Eleman arasi: tutarli spacing (8px grid)
- ASLA "ekrana sigdirmak" icin sikistirma
```

### 6. Motion with Purpose
```
- Her animasyon bir anlam tasir (gelen icerik, degisen state)
- Subtle: 200-300ms, ease-in-out
- Spring physics (iOS hissi — overshoot + settle)
- Scroll-triggered reveal (yukaridaan asagi, soldan saga)
- prefers-reduced-motion ZORUNLU kontrol
```

### 7. Color as Communication
```
- Primary color = brand identity (KISA kullan, ETKILI kullan)
- Neutral dominant (sayfanin %80'i neutral tonlar)
- Renk = anlam: yesil=basari, kirmizi=hata, mavi=bilgi
- Dark mode: sadece ters cevirme DEGIL — yeniden tasarla
  (koyu arka plan + hafif ogeleer + farkli golge)
```

## Somut Kurallar (Claude Icin)

```
1. Sayfada 1 HERO oğe olsun — her sey esit buyuklukte OLMASIN
2. Card grid yapiyorsan FEATURED + SMALL pattern kullan (3 esit card YASAK)
3. Buton hiyerarsisi: sayfada max 1 primary CTA, gerisi secondary/ghost
4. Body text: 16px, line-height 1.6, max-width 65ch (okuma konforu)
5. Baslik: 32px+ (kucuk baslik = korkak tasarim = AI gorunumu)
6. Padding: 24px min (16px = sikisik = AI gorunumu)
7. Section gap: 64px+ (40px = sikisik)
8. Border: 1px, neutral-200 (kalin border = amateur)
9. Shadow: sm veya md (lg = agresif, none = flat/boring)
10. Border radius: tutarli — ya hep md ya hep lg, karistirma
11. Empty state: illustration + sicak metin + CTA (generic icon + "no data" YASAK)
12. Form: label uzerinde, input genislig full-width, aralarında 16-24px gap
13. Table: zebra stripe YASAK (Apple kullanmaz), hover row highlight kullan
14. Modal: backdrop-blur + shadow-2xl (flat overlay YASAK)
15. Toast: sag ustte, subtle, 3s auto-hide (buyuk renkli banner YASAK)
```

## Claude Kurallari

1. Generic layout uretme — her sayfa unique hissettirmeli
2. Her sey ortada + simetrik = AI gorunumu — asymmetric balance kullan
3. "No data found" YASAK — sicak, insani empty state yaz
4. Tum butonlar ayni boyut YASAK — hiyerarsi olustur
5. Whitespace'den korkma — Apple whitespace SEVER
6. Basliklar CESUR (32px+), body INCE (16px regular)
7. Shadow subtle, border ince, radius tutarli
8. Renk %80 neutral + %20 brand — over-colorful = AI gorunumu
9. Animation purposeful ve subtle — gereksiz animation = distraction
10. "Template gibi gorunuyor" hissi varsa YENIDEN TASARLA
