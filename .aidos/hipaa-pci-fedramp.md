---
id: hipaa-pci-fedramp
title: HIPAA + PCI DSS + FedRAMP + ISO 27001
triggers: [hipaa, pci dss, pci, fedramp, iso 27001, phi, healthcare, payment compliance]
domains: [compliance, security, finance]
taskTypes: [audit, security-review]
weight: 7
---

# HIPAA + PCI DSS v4 + FedRAMP + ISO 27001 Compliance Matrix

## Neden GDPR/KVKK/SOC2 Yetmez?

SOC2 genel amaçlı, ama sektör-spesifik regülasyonlar ek gereksinimler getirir:

- **Sağlık** (ABD) → HIPAA
- **Ödeme kartları** → PCI DSS v4
- **ABD federal** → FedRAMP
- **Uluslararası bilgi güvenliği** → ISO 27001

Yanlış framework'te satış yapmaya kalkışmak = deal kaybı + yasal risk.

## HIPAA (US Healthcare)

### Kapsam

**PHI (Protected Health Information)**: bireyi tanımlayabilen herhangi bir sağlık verisi.
İsim + teşhis, doğum tarihi + hasta no, bir görüntü bile PHI olabilir.

**Covered Entity**: sağlık sağlayıcısı, sağlık sigortası, clearinghouse
**Business Associate**: CE adına PHI işleyen vendor (SaaS, cloud, analytics)

→ BA olarak çalışıyorsan **BAA (Business Associate Agreement)** imzalamak zorundasın.
BAA olmadan PHI almak = otomatik HIPAA ihlali.

### Üç ana kural

1. **Privacy Rule** — minimum necessary, hasta izni (authorization)
2. **Security Rule** — administrative / physical / technical safeguards
3. **Breach Notification Rule** — 60 gün içinde HHS + etkilenen hastalar

### Teknik gereklilikler

```yaml
# hipaa-controls.yaml
encryption:
  at_rest: AES-256                  # S3 SSE-KMS, RDS encryption
  in_transit: TLS 1.2+
  key_rotation: annual
audit_logs:
  retention_years: 6                # HIPAA minimum 6 yıl
  tamper_evident: true              # append-only
  fields_required:
    - user_id
    - phi_record_id
    - action                        # read / write / export
    - timestamp
    - source_ip
access_controls:
  unique_user_id: true              # shared account YASAK
  auto_logoff_minutes: 15
  mfa_required: true
```

```typescript
// WRONG — PHI erişimi loglanmıyor
async function getPatient(id: string) {
  return db.patients.findById(id);
}

// RIGHT — her PHI erişimi audit log'a yazılır
async function getPatient(id: string, ctx: RequestContext) {
  const patient = await db.patients.findById(id);
  await auditLog.write({
    event: "phi.read",
    actor: ctx.userId,
    resource: `patient:${id}`,
    purpose: ctx.accessPurpose, // minimum necessary gereği
    ip: ctx.ip,
    ts: new Date(),
  });
  return patient;
}
```

## PCI DSS v4 (Card Payments)

### 12 ana gereklilik (özet)

1. Firewall kur ve bakımını yap
2. Vendor default şifreleri değiştir
3. Kart sahibi verisini koru (storage)
4. Kart verisini şifreli transfer et
5. Malware korumasını aktif tut
6. Güvenli sistem ve uygulama geliştir
7. Access control — need-to-know
8. Unique ID, MFA
9. Fiziksel erişim kontrolü
10. Logging + monitoring
11. Güvenlik testleri (pen test, ASV scan)
12. Bilgi güvenliği politikası

### Merchant levels

| Level | Kart işlemi / yıl | Gereklilik |
|---|---|---|
| 1 | > 6M | Annual on-site QSA audit |
| 2 | 1M–6M | Annual SAQ, quarterly scan |
| 3 | 20K–1M e-com | SAQ |
| 4 | < 20K | SAQ, quarterly scan |

### Asla saklanmayacak veriler

```typescript
// WRONG — CVV saklanıyor, PCI otomatik FAIL
await db.payments.insert({
  pan: card.number,         // FAIL
  cvv: card.cvv,            // FAIL — ASLA
  track_data: card.track1,  // FAIL — ASLA
});

// RIGHT — PAN tokenize, CVV asla saklanmaz
const token = await stripe.tokens.create({ card });
await db.payments.insert({
  stripe_token: token.id,   // Token sakla
  last4: token.card.last4,  // Last4 OK
  brand: token.card.brand,
});
// Tokenization sayesinde CDE (Cardholder Data Environment) scope'u küçülür
```

### Network segmentation

CDE ayrı VLAN / VPC — genel ağdan izole. Scope küçültmek = denetim kolaylığı.

## FedRAMP (US Federal)

### Impact levels

- **Low** — public data, minimal confidentiality
- **Moderate** — çoğu federal SaaS (AWS GovCloud, Azure Gov)
- **High** — yaşam-kritik, emniyet (DHS, DoD)

### Authorization yolları

- **JAB (Joint Authorization Board)** — DoD/DHS/GSA, "P-ATO", premium
- **Agency ATO** — tek ajans sponsor

### Zorunluluklar

- **FIPS 140-2/3** validated cryptography (non-US cipher YASAK)
- **NIST 800-53 controls** (Moderate = 325 control)
- **Continuous monitoring** — monthly vulnerability scan, POA&M
- US persons only for privileged access (bazı ajanslarda)

```typescript
// WRONG — genel Node crypto, FIPS değil
import crypto from "crypto";

// RIGHT — FIPS mode AWS GovCloud/Azure Gov'da aktif
// Node: OPENSSL_CONF ile FIPS openssl
// AWS KMS fips endpoint: kms-fips.us-gov-west-1.amazonaws.com
```

## ISO 27001

Uluslararası ISMS (Information Security Management System) standardı.

- **Annex A controls**: 2013'te 114, 2022'de 93 (gruplandırıldı)
- **SoA (Statement of Applicability)** — hangi control uygulanabilir
- **Risk assessment methodology** yazılı olmalı
- **PDCA cycle** — Plan, Do, Check, Act
- Avrupa & APAC kurumsal satışında SOC2 yerine ISO 27001 istenebilir

## Karar Matrisi

| Hedef pazar | Minimum framework |
|---|---|
| ABD startup B2B | SOC2 Type II |
| ABD sağlık | SOC2 + HIPAA + BAA |
| Global e-com + card | SOC2 + PCI DSS |
| ABD federal | FedRAMP Moderate |
| Avrupa kurumsal | SOC2 + ISO 27001 + GDPR |
| Türkiye kamu | ISO 27001 + KVKK |

## Ters Örnek

```
WRONG: "SOC2 alırız, her yere satarız."
  → Hastane BAA istedi, HIPAA yok → deal lost
  → Federal kurum FedRAMP istedi → authorize olamıyoruz
  → Card payment var, PCI SAQ doldurulmadı → processor terminated

RIGHT: Başlangıç: SOC2 Type II
  Sağlık gelince: HIPAA + BAA templates hazır
  Kart: Stripe/Adyen (PCI DSS outsource)
  Federal: FedRAMP Moderate (12–18 ay planla)
```

## DPA + Sub-processor Registry

- DPA (Data Processing Agreement) her müşteri için hazır
- Sub-processor listesi public sayfada (changes → 30 gün önceden duyuru)
- Data residency matrix: her veri hangi bölgede?

## Claude Kurallari

- Sağlık vendor'ı olarak PHI alıyorsan **BAA olmadan asla** başlama
- CVV / full track data / PIN **asla** saklanmaz (PCI otomatik fail)
- PAN'i tokenize et — CDE scope'unu minimize et
- HIPAA audit log'ları en az 6 yıl, append-only, tamper-evident
- FedRAMP = FIPS validated cryptography kullan (AWS GovCloud endpoint'leri)
- ISO 27001 istiyorsan SoA (Statement of Applicability) dokumante et
- "SOC2 her yere yeter" yanılgısına düşme — sektör framework'ünü ekle
- Sub-processor registry public sayfada, 30 gün önceden değişiklik duyur
- Data residency matrix her bölge için dokumente — Schrems II bilinci
- Her PHI erişiminde purpose (minimum necessary) audit log'a yaz
