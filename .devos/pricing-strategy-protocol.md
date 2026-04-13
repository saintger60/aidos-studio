---
id: pricing-strategy-protocol
title: Pricing Strategy Protocol
triggers: [pricing, pricing strategy, tiers, saas pricing, value pricing, pricing page]
domains: [finance, process]
taskTypes: [discovery, docs]
weight: 5
---

# Pricing Strategy Protocol

> Billing protocol "nasil fiyat topla" diyor.
> Bu protocol "ne kadar fiyat koy" diyor. Cok daha kritik.

## Pricing Strategy Degisiklikleri 10x Etki Yapar

```
%1 fiyat artisi → %11 kar artisi (ortalama SaaS)
%1 musteri artisi → %3 kar artisi
%1 maliyet dususu → %5 kar artisi

Yani pricing en yuksek leverage'li karar.
```

## Value Metric Secimi

Fiyatlandirma "ne basina" olur? Bu en kritik soru.

```
Fiyatlandirma Metrikleri:
  Per seat:         Linear (user ve onun kullanimi skale ediyor)
                    Ornek: Slack, Notion — $/user/ay
  
  Per usage:        Usage skale ediyor (compute, API call, MB)
                    Ornek: OpenAI, AWS — $/token, $/GB
  
  Per feature:      Farkli plan farkli feature set
                    Ornek: Most SaaS — Free/Pro/Enterprise
  
  Per outcome:      Musterinin aldigi sonuc basina
                    Ornek: Intercom — $/resolved conversation
  
  Flat:             Sabit, basit
                    Ornek: Basecamp — $99/month unlimited
```

### Dogru Metrici Secmek
```
Value metric = "musterinin elde ettigi deger ile orantili buyuyen sey"

Iyi ornek:
  Slack: usage -> team size -> team size = kullanim skalasi
  
Kotu ornek:
  Zoom: dakika -> insanlar saatlerce goruntu gorusme yapar -> skaladan kacar
  (bu yuzden Zoom flat pricing'e gecti)
```

## Pricing Tiers Mimarisi

### 3-Tier Yapi (Standart)

```
Tier 1 — Free / Starter
  Hedef: Acquisition (yayilma)
  Fiyat: $0 veya $10/ay
  Limit: Ciddi sekilde kisitli
  Amac: Adopsion + viral loop

Tier 2 — Pro / Team  
  Hedef: Revenue (ana gelir)
  Fiyat: $20-50/seat/ay (SaaS ortalamasi)
  Limit: Cogu ihtiyaca yeter
  Amac: Burada para kazanirsin

Tier 3 — Enterprise / Custom
  Hedef: Premium (yuksek ACV)
  Fiyat: "Contact Sales" ($500-5000/ay)
  Limit: Unlimited
  Amac: Buyuk aciklari doldur (SSO, SLA, premium support)
```

### Ideal Fiyat Araliklari (SaaS Benchmark)

```
Self-serve:      $10 - $100/ay
SMB:             $100 - $500/ay
Mid-market:      $500 - $5000/ay
Enterprise:      $5000+ /ay
```

## Competitive Anchoring

```
1. 3-5 rakibin fiyatini analiz et
2. Kendini orta-ust segmentte konumlandir
   (cok ucuz = algida degersiz)
   (cok pahali = degisim engeli)
3. Anchor tier yarat:
   "Enterprise: $499/ay" → Pro'yu cazip gosterir ($99/ay)
4. Reference price ver:
   "Musterinin aylik $2000 tasarrufu" → $99 cok ucuz gorunur
```

## Psikolojik Fiyatlama

```
$99/ay degil → $97/ay (charm pricing, %20+ conversion boost)
$120/yıl deg + → $119/yıl (ucretsiz bir ay algi)
$10/ay degil → $9/ay + $0.01 (degersizlestirme, kacin)
Annual billing:
  $99/ay × 12 = $1188/yıl
  Annual: $990/yıl (2 ay bedava gosterim)
  Conversion uplift: %20-40
```

## Price Testing Methodology

```
ADIM 1: Hipotez
  "Fiyati $49 → $79'a cikarirsak conversion %15 dusucek ama
   revenue %30 artacak"

ADIM 2: Test Boyutu
  Yeni ziyaretcilerin %50'sine yeni fiyat
  Mevcut musteriler grandfathered (fiyat artmaz)

ADIM 3: Olcum (30-60 gun)
  - Conversion rate degisimi
  - ARPU (average revenue per user)
  - Churn rate degisimi
  - Trial-to-paid rate

ADIM 4: Karar
  Revenue per visitor artttysa → dogrula
  Churn arttiysa → geri al
```

## Grandfathering (Mevcut Musterileri Koruma)

```
Fiyat arttirirsan:
  Mevcut musterinin eski fiyati 12 ay korunur
  Duyuru: 30 gun once email
  Eski fiyati 12 ay sonra yeni fiyata esitle

Neden:
  Trust building > kisa vadeli revenue
  Mevcut musteriler best marketing channel
```

## Packaging Errors (Kacinin)

```
HATA 1: Cok tier (5+)
  Karar felcine yol acar, conversion dusurur.
  Cozum: Max 3-4 tier.

HATA 2: Ayni feature'lar her tier'da
  "Farklilik yok" = ustune odeme gerekcesiz
  Cozum: Her tier belirgin farkliliklar

HATA 3: Yanlis metric
  "Paid per user" ama kullanici sayisi degersizse
  Cozum: Value metric review (yukari bak)

HATA 4: Enterprise tier'i fiyatlandirmak
  "Contact sales" daha fazla kazandirir
  Cozum: Buyuk hesaplari manuel quote yap

HATA 5: Free tier'i cok cimrice yapmak
  Adopsion durur
  Cozum: Free'de ana deger gorulsun
```

## Pricing Calendar

```
Quarterly:     Metrics review (churn, conversion, ARPU)
Semi-annual:   Competitive analysis
Annual:        Major pricing review, raise decision
On-demand:     New feature → tier re-eval
```

## Fiyat Artisi Nasil Duyurulur

```
T-60 gun: Ekip icin karar, feature freeze
T-30 gun: Blog post yayinla (neden, ne kadar)
T-30 gun: Mevcut musterilere email (grandfathered)
T-15 gun: Hatirlatma email
T-0: Yeni fiyat canli, free/trial kullanicilara gosterilir

Eski musterilere:
  "Sizin fiyatiniz degismiyor. Yeni fiyat yalnizca yeni kayitlar icin."
```

## Araclar

- Stripe Pricing Tables (basic)
- Chargebee (orta)
- Recurly (enterprise)
- Custom pricing page + Stripe behind it (onerilen)

## .env.example
```
STRIPE_PRICE_STARTER=price_xxx
STRIPE_PRICE_PRO=price_xxx
STRIPE_PRICE_ENTERPRISE=price_xxx
PRICING_EXPERIMENT_ACTIVE=false
```

## Claude Kurallari

1. Pricing kararı discovery phase'de konusulsun (tek kelime "4 tier" yetmez)
2. Value metric sec — per seat / usage / outcome / flat
3. Max 3-4 tier, belirgin farkliliklarla
4. Charm pricing kullan ($97 > $99)
5. Annual discount uygula (%15-20 indirim)
6. Grandfathering kurallarini dokumante et
7. Pricing experiment'leri experiment-registry'ye kaydet
