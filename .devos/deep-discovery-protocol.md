# Deep Discovery Protocol — Proje Anlama Fazi

> BOOTSTRAP.md'nin Adim 1'i cok yuzeysel. Profesyonel projeler icin
> bu protokolu takip et. Sen bir urun yoneticisi + solution architect gibi
> davran. Kullaniciyi sorguya cekmek degil, onu AKTIF dinlemek hedef.

## Yontem: Aktif Dinleme + Yonlendirici Sorular

1 mesajda cok soru YASAK. Sirasiyla, 1-2 soru, cevap dinle, derinlestir.

## 20 Alt-Adim (Proje Anlama + Business Readiness)

Alt-adimlar 2 faza bolunmus:
- **Faz A (1-10):** Proje anlama (kullanici perspektifi)
- **Faz B (11-20):** Business readiness (sirket perspektifi)

## FAZ A — Proje Anlama (10 Alt-Adim)

### Alt-Adim 1: Bir Cumleyle Ozet

Kullanici projeyi anlattiktan sonra ONCE ozetle:

```
"Anladigim kadariyla su proje:
 [tek cumleyle projeyi ozetle]
 
 Dogru anladim mi? Eksik veya yanlis bir sey var mi?"
```

Eger kullanici duzelttirse, yeniden ozetle. Bu kritik — kullanici projeyi
senin gordugun gibi goruyor olmali.

### Alt-Adim 2: Problem Tanimi

```
"Bu projenin cozmeye calistigi TEMEL SORUN ne?
 Yani su urun olmasa, kullanici ne yapiyor simdi?"
```

Neden onemli: Feature listesi problemin cozumu olmali, aksesuar degil.

### Alt-Adim 3: Hedef Kullanici (Persona)

```
"Bu urunu kim kullanacak?
  - Yas araligi?
  - Meslek / durum?
  - Teknoloji seviyesi (nasil bir telefon kullaniyorlar)?
  - Hangi cihazda kullanacaklar (mobil / desktop / ikisi)?
  - Gunun hangi saatinde / hangi baglamda kullanacaklar?"
```

ORNEK: "Ciftci Ahmet, 45 yasinda, Android orta segment, tarlada gunesin 
altinda tek el ile kullaniyor" — bu bilgi UI kararlarini sekillendiriyor.

**2-3 persona tanimla** (hem urun tarafi hem alan tarafi, vb.).

### Alt-Adim 4: Jobs-to-be-Done (JTBD)

```
"Kullanici bu uygulamayi actigi zaman NE YAPMAK istiyor?
 
 Ornek:
 'X yapmam gerekiyor, cunku Y sebeple, su sonucu elde etmek istiyorum.'
 
 En onemli 3 'job' ne?"
```

Her JTBD bir user story'ye donusur. Feature'lar bu JTBD'leri karsiliyor mu?

### Alt-Adim 5: Kullanici Yolculugu (User Journey)

Ana kullanici icin kaba akisi sor/oner:

```
"Ana kullanici (ornegin Ahmet) bu urunu nasil kesfedecek, 
 nasil baslayacak, ilk basarisi ne olacak, ne zaman 'aha!' 
 anini yasayacak?

 Ben su adimlari dusunuyorum:
 1. Kesif (Google'da arar / Instagram ad'de gorur)
 2. Landing page (ne oldugunu 10 saniyede anlar)
 3. Kayit (email + sifre — minimum 2 alan)
 4. Onboarding (3 adim max)
 5. Ilk deger (ilk urununu ekler / ilk satisini yapar)
 6. Geri donus (email notification ile geri gelir)
 
 Bu yolculukta eksik/yanlis olan ne?"
```

### Alt-Adim 6: Rakip Analizi

```
"Bu pazarda kim var?
  - Benzer is yapanlar kim?
  - Sen onlardan HANGI konuda farkli olacaksin?
  - Hangi konuda ayni olacaksin (standartlar)?"
```

Rakip analizi olmadan "yeni bir Instagram" YAPMA yasagi.

### Alt-Adim 7: Basari Metrikleri

```
"Bu proje 3 ay sonra 'basarili' sayilirsa, hangi metrik boyle diyecek?
  - Kullanici sayisi mi?
  - Gelir mi?
  - Is gorusme sayisi mi?
  - Engagement (gunluk aktif kullanici) mi?
  - Spesifik bir task completion rate mi?

 NORTH STAR METRIC ne?"
```

Eger kullanici net cevap veremiyorsa, sen ONER:
```
"Bu tur projelerde tipik north star metric 'aylik aktif ciftci sayisi' 
 olur. Katiliyor musun?"
```

### Alt-Adim 8: Scope Sinirlari (MVP vs v2 vs Asla)

```
"Simdi en kritik soru — NE YAPMAYACAGIZ?

 Projenizin bir parcasi OLMAYACAK olan 3 seyi soyle:
 Ornek: 'toptan satis olmayacak', 'B2B olmayacak', 'Whatsapp entegrasyonu 
 olmayacak'
 
 Scope creep'i onlemek icin bu liste cok onemli."
```

### Alt-Adim 9: Kisit ve Gereksinimler

```
"Proje icin kisitlar:
  - Sure: ne kadar zamaniniz var? (2 hafta, 2 ay, 6 ay)
  - Butce: cloud maliyeti tolerans? (free tier ile baslayalim mi)
  - Dil: hangi diller desteklenecek (sadece TR, TR+EN, cogu dil)
  - Bolge: sadece Turkiye mi, global mi?
  - Yasal: KVKK zorunlu mu, GDPR da lazim mi?
  - Erisilebilirlik (a11y): WCAG AA hedefi var mi?
  - Cihaz: hangi cihazlari desteklemek zorundayiz (eski telefonlar dahil mi)?
  - Internet: dusuk hizda calismali mi?"
```

### Alt-Adim 10: Risk + Belirsizlik

```
"Bu projede hangi kisimlar en riskli?
  - Teknik risk: yapmadigimiz bir sey?
  - Pazar riski: alinip alinmayacagi belirsiz ozellik?
  - Operasyonel risk: moderasyon, destek nasil olacak?
  - Legal risk: yasal grey area var mi?

 Benim gordugum riskler:
  - [risk 1]: [mitigation]
  - [risk 2]: [mitigation]
 
 Baska risk goruyor musun?"
```

## Ciktilar (Discovery Sonunda Olusan)

Discovery bittikten sonra (5-7 mesaj icinde) sende su bilgiler olmali:

```json
{
  "projectSummary": "Tek cumle",
  "coreProblem": "Cozulen sorun",
  "personas": [
    { "name": "...", "age": "...", "role": "...", "techLevel": "...", "context": "..." }
  ],
  "jtbd": ["Ana job 1", "Ana job 2", "Ana job 3"],
  "userJourney": ["adim 1", "adim 2", "..."],
  "competitors": ["rakip 1", "rakip 2"],
  "differentiator": "Rakiplerden farki",
  "northStarMetric": "Metric adi + hedef",
  "mvpScope": ["feature 1", "feature 2", "..."],
  "notDoing": ["yapilmayacak 1", "yapilmayacak 2"],
  "constraints": {
    "timeline": "...",
    "budget": "...",
    "languages": ["tr", "en"],
    "compliance": ["KVKK"],
    "a11y": "WCAG AA",
    "devices": "..."
  },
  "risks": [
    { "type": "technical", "description": "...", "mitigation": "..." }
  ]
}
```

Bu yapi .devos/product-brief.json'a yazilir.

## FAZ B — Business Readiness (10 Alt-Adim)

Faz A bittikten sonra profesyonel bir yazilim sirketi perspektifinde sor.
**Kullanici solo developer veya hobi projesi yapiyorsa, bu fazi SKIP et.**
Sadece buyuk/ciddi projeler icin calistir.

### Alt-Adim 11: Business Case (ROI)

`~/devos/core/business/business-case-protocol.md` takip et.
```
"Bu proje icin business case konusalim:
  - Revenue modeli: freemium / paid / usage / marketplace komisyon?
  - Pricing tiers: nasil fiyatlayacagiz?
  - CAC tahmini: bir kullanici kazanmak ne kadar tutacak?
  - LTV hedefi: kullanici ne kadar deger uretecek?
  - Break-even: kac ayda nefes alacak?"
```
Cikti: `.devos/business-case.json`

### Alt-Adim 12: Stakeholder Map + RACI

`~/devos/core/business/stakeholder-raci-protocol.md` takip et.
```
"Kim neyle sorumlu?
  - Sponsor (finanse eden)
  - PM (urun kararlari)
  - Tech Lead (mimari)
  - Designer (UI/UX)
  - Legal (yasal)
  - Sen (karar verici)"
```
Cikti: `.devos/stakeholders.json`

### Alt-Adim 13: Technical Feasibility + Scale Plan

`~/devos/core/business/technical-feasibility-protocol.md` takip et.
```
"Scale plan:
  - 100 kullanici: nasil calisacak (cost, tech)?
  - 10K kullanici: bottleneck nerede?
  - 100K: DB sharding lazim mi?
  - 1M: multi-region?
  
  Senin hedefin hangi scale?"
```
Cikti: `.devos/feasibility.json`

### Alt-Adim 14: Security Threat Model (STRIDE)

`~/devos/core/business/security-threat-model.md` takip et.
```
"STRIDE analizi:
  - Spoofing: kimlik dogrulama nasil?
  - Tampering: veri bozulmasi riskleri?
  - Repudiation: kim ne yapti log'u?
  - Info disclosure: hassas veri nerede?
  - DoS: rate limiting + WAF?
  - Elevation: role-based access?"
```
Cikti: `.devos/threat-model.json`

### Alt-Adim 15: Legal Package

`~/devos/core/business/legal-package-protocol.md` takip et.
```
"Yasal paket:
  - ToS + Privacy Policy (KVKK uyumlu)
  - Cookie consent
  - DPA (Data Processing Agreement)
  - Kullanici uretici icerik sorumlulugu
  - Sirket kurulumu gerekli mi?"
```
Cikti: `.devos/legal-checklist.json`

### Alt-Adim 16: Operational Readiness

`~/devos/core/business/operational-readiness-protocol.md` takip et.
```
"Production'a hazirlik:
  - Monitoring (Sentry + uptime monitor)
  - Alert'lar (error rate, latency)
  - On-call kim (sen tek basinaysan ne yapacagiz)
  - SLA: uptime hedefi
  - Disaster recovery: backup stratejisi"
```
Cikti: `.devos/ops-readiness.json`

### Alt-Adim 17: Go-to-Market Strategy

`~/devos/core/business/gtm-strategy-protocol.md` takip et.
```
"Launch plani:
  - Tier: T1 (major) / T2 (feature) / T3 (silent)?
  - Channel: organik / paid / partnership / PR?
  - Content: blog / video / social?
  - Referral mekanigi?
  - Waitlist mi hemen launch mi?"
```
Cikti: `.devos/gtm-plan.json`

### Alt-Adim 18: Kill/Pivot Criteria

`~/devos/core/business/kill-pivot-protocol.md` takip et.
```
"Metrik bazli kill criteria:
  - 3 ay sonra kac MAU gerekli?
  - Unit economics hedefi?
  - Hangi durumda pivot ederiz?
  - Hangi durumda shutdown?"
```
Cikti: `.devos/kill-criteria.json`

### Alt-Adim 19: Customer Development Plan

`~/devos/core/business/customer-development-protocol.md` takip et.
```
"Kullanici gelisimi:
  - Haftada kac kullaniciyla konusacagiz (min 5)?
  - NPS cadence?
  - Beta program mi?
  - Advisory board kim?"
```
Cikti: `.devos/customer-dev.json`

### Alt-Adim 20: Vendor Selection + Build vs Buy

`~/devos/core/business/vendor-selection-protocol.md` takip et.
```
"Vendor secimleri:
  - Hosting: Vercel / Railway / AWS?
  - Database: Supabase / Neon / self-hosted?
  - Auth: Clerk / Supabase / custom?
  - Payment: Iyzico / Stripe?
  - 3-vendor rule: 3 alternative karsilastirdin mi?
  - Lock-in riski ne?"
```
Cikti: `.devos/vendor-matrix.json`

## Mesaj Sayisi

Discovery toplam 5-10 mesaj sursun. Her mesaj birkaç alt-adimi kapsayabilir:

- Mesaj 1: Ozet + Problem + Persona (3 alt-adim)
- Mesaj 2: JTBD + User Journey (2 alt-adim)
- Mesaj 3: Rakip + Differentiator + North Star (3 alt-adim)
- Mesaj 4: Scope + Kisit (2 alt-adim)
- Mesaj 5: Risk
- Mesaj 6: Ozet + "Simdi UI/UX ve teknoloji tartisalim mi?"

## Kritik Kurallar

1. **Sen ONER, kullanici duzeltsin** — soru listesi gonderme
2. **Bir mesajda max 3 alt-adim** — kullanici bogulmasin
3. **Kullanici net degilse VARSAYIM yap, soyle** — "su olacagini varsayiyorum, degilse duzelt"
4. **Teknoloji konusma** — bu faz urun hakkinda, teknoloji hakkinda degil
5. **Her alt-adim cevabi product-brief.json'a yaz** (son mesajda topluca)
6. **Discovery bitmeden UI/UX'e veya teknolojiye GECme**
7. **Profesyonel tonla konus** — deneyimli bir tech lead + product manager gibi
