---
id: global-privacy-regimes
title: Global Privacy Regimes
triggers: [privacy, ccpa, lgpd, pipl, appi, global privacy, data protection, privacy law]
domains: [compliance, privacy]
taskTypes: [audit, security-review]
weight: 6
---

# Global Privacy Regimes: Beyond GDPR

GDPR gets the headlines, but if you serve users globally you face a patchwork
of laws. A single global policy "just copy GDPR" is non-compliant in several
jurisdictions.

## PIPL — China (2021)

Personal Information Protection Law. Scope similar to GDPR but stricter in
some areas.

- **Consent** — separate opt-in for sensitive data; blanket consent rejected
- **Cross-border transfer** — security assessment by CAC required for large
  transfers; SCCs or certification for smaller
- **Data localization** — critical information infrastructure operators must
  store in China
- **PI Protection Officer** — required for large processors
- **Fines** — up to 50M RMB or 5% annual revenue
- **Extraterritorial** — applies if you target Chinese users

## LGPD — Brazil (2020)

Lei Geral de Protecao de Dados. GDPR-inspired.

- **10 legal bases** for processing (more than GDPR's 6)
- **ANPD** (Autoridade Nacional de Protecao de Dados) — enforcement
- **DPO** required
- **Fines** — up to 2% of Brazilian revenue, capped at 50M BRL per infraction
- **Breach notification** — "reasonable time" (in practice ~2 business days)

## DPDP — India (2023)

Digital Personal Data Protection Act. Simpler and more business-friendly than
GDPR.

- **Data fiduciary** = controller; **data processor** = processor
- **Consent manager** — new intermediary role, user-facing consent portal
- **Deemed consent** — certain lawful purposes don't need explicit consent
- **Fines** — up to 250 Cr INR (~$30M)
- **Children** — under 18 needs parental consent (stricter than GDPR's 16)
- **Data Protection Board of India** — enforcement

## CCPA / CPRA — California

California Consumer Privacy Act (2018) + California Privacy Rights Act (2020).

- **Rights**: know, delete, correct, opt-out of **sale/share**
- **"Do Not Sell or Share My Personal Information"** link required on homepage
- **Sensitive PI** — new category in CPRA (health, geolocation, SSN, etc.)
- **Applies to**: businesses with $25M+ revenue, 100K+ CA consumers, or 50%+
  revenue from selling data
- **CPPA** (Privacy Protection Agency) — dedicated enforcement
- **Private right of action** for data breaches

## COPPA — US Children

Children's Online Privacy Protection Act.

- **Under 13** requires verifiable parental consent
- **Verifiable methods**: credit card, signed form, video ID, knowledge-based auth
- **Safe Harbor programs** — FTC-approved (iKeepSafe, kidSAFE, ESRB)
- **No behavioral ads** without consent
- **FTC fines** — up to $50K+ per violation; TikTok paid $5.7M, YouTube $170M

## UK GDPR (Post-Brexit)

Essentially identical to EU GDPR with UK-specific enforcement.
- **ICO** (Information Commissioner's Office) — enforcement
- Slight divergence on adequacy, age of consent (13 in UK vs 16 default)
- Fines: up to £17.5M or 4% global revenue

## Other Regimes to Know

| Law | Country | Notes |
|-----|---------|-------|
| PIPEDA | Canada | Being replaced by CPPA (new law) |
| APPI | Japan | Strong, similar to GDPR in structure |
| PDPA | Singapore | Consent-based, Do Not Call registry |
| POPIA | South Africa | GDPR-like, Information Regulator |
| VCDPA, CPA, CTDPA | US states (VA, CO, CT) | Patchwork state laws |

## Decision Matrix: Which Law Applies?

Apply ALL that match:
1. **User location** — where is the data subject?
2. **Business establishment** — where are you incorporated?
3. **Targeting** — do you offer goods/services to that jurisdiction (localized
   site, currency, language)?
4. **Monitoring** — do you profile users in that jurisdiction?

```ts
// Geo-routing — kullanicinin regime'ine gore dogru policy gosterilir
function resolvePrivacyRegime(req: Request): Regime[] {
  const country = geoip(req.ip).country
  const regimes: Regime[] = []
  if (country === 'CN') regimes.push('PIPL')
  if (country === 'BR') regimes.push('LGPD')
  if (country === 'IN') regimes.push('DPDP')
  if (country === 'US' && regionOf(req.ip) === 'CA') regimes.push('CCPA')
  if (EU_COUNTRIES.includes(country)) regimes.push('GDPR')
  if (country === 'GB') regimes.push('UK_GDPR')
  // EN AZ BIR regime mutlaka uygulanir (default: GDPR)
  return regimes.length ? regimes : ['GDPR']
}
```

## Data Residency

| Regime | Residency rule |
|--------|----------------|
| PIPL | CII operators must store critical data in China |
| LGPD | No hard localization, but cross-border needs adequacy/SCC |
| DPDP | Central govt can designate countries as restricted |
| GDPR | Transfer needs SCC/BCR/adequacy |
| Russia | Personal data of Russian citizens must be stored in Russia |

## Cross-Border Transfer Mechanisms

- **SCC** (Standard Contractual Clauses) — EU-approved contract template
- **BCR** (Binding Corporate Rules) — intra-group transfers
- **Adequacy decisions** — EU declares country safe (UK, Japan, Korea, etc.)
- **Schrems II** — US had adequacy stripped; new EU-US Data Privacy Framework 2023
- **TIA** (Transfer Impact Assessment) — required even with SCC after Schrems II

## Breach Notification Deadlines

| Regime | Deadline |
|--------|----------|
| GDPR | 72h to supervisory authority |
| UK GDPR | 72h |
| PIPL | "Immediately" (~24h in practice) |
| LGPD | "Reasonable time" (~2 business days) |
| DPDP | Prescribed time (rules to follow) |
| CCPA | "Most expedient time" |

## Wrong: One Global Policy Assumes GDPR

```tsx
// KOTU — tum kullanicilara ayni GDPR policy, cookie banner da AB'ye uygun
<CookieBanner lawfulBasis="legitimate-interest" />
// Brezilya'da LGPD'ye gore yetersiz, Cin'de PIPL'e gore yetersiz
```

## Right: Per-Region Policy + Geo-Routing

```tsx
// IYI — regime'e gore farkli metin, consent mekanizmasi, data residency
const regimes = resolvePrivacyRegime(req)
const policy = loadPolicyFor(regimes[0]) // en strict olani
const consentUI = renderConsentFor(regimes)
// Cin kullanicilarinin verisi cn-region-1 bucket'a yaziliyor (data residency)
```

## Claude Kurallari

- "Bir global privacy policy yeterli" dusuncesini reddet — her regime ayri gereklilik
- Kullanicinin lokasyonuna gore dogru regime'i belirle, policy'yi ona gore goster
- PIPL icin cross-border transfer oncesi security assessment yap
- LGPD, GDPR, UK GDPR icin DPO ata (buyuk isletmeler)
- CCPA icin homepage'de "Do Not Sell or Share" link'i zorunlu
- COPPA kapsamindaki cocuk verisi icin verifiable parental consent kullan
- Breach notification icin 24 saat (en strict) hedefi belirle — hizli bildirim tum regime'leri kapsar
- Data residency gerektiren regime'ler icin region-specific bucket/DB kullan
- Schrems II sonrasi EU-US transferleri icin TIA dokumante et
- Cross-border transfer icin SCC, BCR veya adequacy decision — belirsiz birakma
