---
id: hr-operations-protocol
title: HR Operations Protocol
triggers: [hr, people ops, onboarding employee, offboarding, benefits, hr operations]
domains: [process]
taskTypes: [docs]
weight: 2
---

# HR Operations Protocol

## Payroll Cadence + Tooling

### Turkey (SGK + Gelir Vergisi)
- **Payroll day:** 1st of each month (maaş)
- **SGK bildirimi:** Ay sonuna kadar e-bildirge üzerinden
- **Muhtasar beyanname:** Aylık (15. güne kadar)
- **Gelir vergisi stopajı:** Kümülatif vergi dilimine göre (%15→%20→%27→%35)
- **SGK işçi payı:** %14 (7.5% sağlık + 9% emeklilik - 2.5% işsizlik)
- **SGK işveren payı:** %20.5 + %2 işsizlik
- **Asgari ücret (2026):** ~25,000 TL brüt (güncel rakamı SGK.gov.tr'den teyit et)

**Tooling comparison:**
| Tool | Best For | Monthly Cost |
|------|---------|-------------|
| **Bordro365** | Turkey-only, SGK entegrasyonu | ~500-1500 TL/employee |
| **Logo Bordro** | Enterprise Turkey | Lisans bazlı |
| **Rippling** | Global team with Turkey entity | $8+/user USD |
| **Manuel + Mali Müşavir** | <5 person, pre-product | Mali müşavir ~3000 TL/mo |

**Recommended:** Mali müşavir until 10 employees, Bordro365 at 10+

---

## Benefits Enrollment

### Turkey Mandatory
- SGK sağlık sigortası (zorunlu, işveren katkılı)
- Yıllık izin (1 yıldan sonra 14 iş günü, 5 yıl sonra 20 gün)
- Kıdem tazminatı (her yıl için 30 günlük brüt maaş)

### Startup Additions (Competitive Package)
```yaml
health_insurance:
  provider: "Allianz / Axa / Anadolu Sigorta"
  coverage: "Tamamlayıcı sağlık sigortası (tamamlar SGK'yi)"
  employer_contribution: "100%"
  enrollment_window: "İşe başlangıçtan 30 gün içinde"

equipment_stipend:
  laptop: "MacBook Pro M4 veya $2000 eşdeğeri"
  peripherals: "500 TL/ay home office"
  internet: "300 TL/ay (net maaşa eklenir)"

professional_development:
  budget: "10,000 TL/yıl kişi başı"
  approval: "Manager onayı yeterli <5000 TL"

meals:
  yemek_kartı: "Multinet veya Sodexo — 100 TL/iş günü (vergi muafiyeti sınırına kadar)"
```

---

## PTO Policy Template

### Option A: Fixed (Önerilen, 0-20 kişi arası)
```
Kıdem 1-5 yıl: 21 iş günü (yasal 14 + 7 şirket eklemesi)
Kıdem 5+ yıl:  26 iş günü
Mazeret izni:   3 gün/yıl (evlilik, cenaze, doğum)
Hastalık izni:  SGK raporlu hastalık = sınırsız, SGK öder
```

**Onay süreci:**
- 1-3 gün: Direkt manager Slack onayı yeterli (HR sistemine gir)
- 4+ gün: Manager + HR, 2 hafta önceden bildir
- 2+ hafta: Manager + CXO, 1 ay önceden bildir

### Option B: Unlimited (Dikkatli kullan)
- Yöneticiler minimum 15 gün "tavsiye" etmeli
- Unlimited = genelde daha az izin kullanılır, Türk çalışanlar tercih etmez
- Kıdem tazminatı hesabını zorlaştırmaz

---

## Performance Review Cycles

### Quarterly Check-in (30 min, informal)
```markdown
Agenda:
1. What went well last quarter?
2. What was harder than expected?
3. What do you need from me / the company?
4. Goals for next quarter (2-3 max)
```

### Annual Review (Formal, compensation linked)
**Timeline:**
- Hafta 1: Self-assessment (template doldur)
- Hafta 2: 360 feedback toplanır (3-5 peer + manager)
- Hafta 3: Manager review meeting (1h)
- Hafta 4: Compensation adjustment + equity refresh kararı

**Rating scale (5-point):**
- 5: Exceptional — exceeded all goals, raised the bar
- 4: Strong — met all goals, exceeded some
- 3: Meets expectations — solid contributor
- 2: Needs improvement — clear gaps, PIP candidate
- 1: Not meeting bar — separation likely

---

## Compensation Bands (Turkey, 2026 Gross TL/month)

| Level | Title Example | Band (TL/mo gross) | Equity |
|-------|-------------|-------------------|--------|
| L1 | Junior Engineer, SDR | 40K-60K | 0.05-0.1% |
| L2 | Mid Engineer, AE | 65K-90K | 0.1-0.25% |
| L3 | Senior Engineer, Senior AE | 95K-140K | 0.25-0.5% |
| L4 | Staff/Lead Engineer, Head of X | 145K-200K | 0.5-1.0% |
| L5 | Principal, VP, Director | 200K-300K | 1.0-2.0% |

*Not: USD ödeniyorsa (Wise/Deel gibi): L3 senior = $3K-$5K/mo uzaktan market*

---

## Termination Procedures

### Voluntary (İstifa)
1. İhbar öneli verilmeli (1 yıl altı: 2 hafta, 1-3 yıl: 4 hafta, 3-5 yıl: 6 hafta, 5+ yıl: 8 hafta)
2. Offboarding checklist başlat (aşağıda)
3. Kıdem tazminatı: İstifada YOK (emeklilik, askerlik veya iş göremezlik hariç)
4. İhbar tazminatı: Karşılıklı mutabakat ile atlatılabilir

### Involuntary (İşveren tarafından)
1. **PIP (Performance Improvement Plan):** 30-60 gün, yazılı hedefler, haftalık check-in
2. Eğer PIP başarısız: hukuki danışmanla görüş
3. Yazılı fesih bildirimi + noter tebligatı (iş güvencesi kapsamındaysa)
4. Kıdem tazminatı hesapla ve öde (>1 yıl çalışmışsa)
5. **Geçersiz fesih riski:** 30+ çalışanı olan işyerlerinde iş güvencesi kanunu geçerli

---

## Offboarding Checklist

```yaml
access_revocation:
  - [ ] Google Workspace hesabı devre dışı (IT, hemen)
  - [ ] GitHub org'dan çıkar
  - [ ] Slack deactivate
  - [ ] AWS/GCP/Azure IAM kullanıcısını sil
  - [ ] Password manager (1Password) üyeliğini kaldır
  - [ ] Müşteri CRM (HubSpot) erişimini kaldır
  - [ ] Notion workspace çıkar

equipment_return:
  - [ ] Laptop (7 gün içinde iade veya kargo)
  - [ ] Ekipman formu imzalatılmış
  - [ ] Laptop factory reset yapıldı + MDM unenrolled

legal:
  - [ ] NDA ve gizlilik yükümlülükleri hatırlatıldı (yazılı)
  - [ ] IP assignment hâlâ geçerli (hatırlatma emaili)
  - [ ] Non-solicitation varsa hatırlat

financial:
  - [ ] Son maaş hesapla (kıdem + kullanılmayan izin parası)
  - [ ] Expense report varsa kapat
  - [ ] Bordroya son işlemi bildir

knowledge_transfer:
  - [ ] Kritik dokümanlar Notion'a taşındı
  - [ ] Müşteriler notify edildi (gerekirse)
  - [ ] Handoff meeting yapıldı
```

---

## Turkish Labor Law Quick Reference

| Konu | Kural |
|------|-------|
| Deneme süresi | Maks 2 ay (TİS ile 4 aya uzatılabilir) |
| Fazla mesai | Saatlik ücretin %50 fazlası, yılda 270 saat limit |
| Doğum izni | 16 hafta (8 öncesi + 8 sonrası); çoğul gebelikte 18 hafta |
| Babalık izni | 5 iş günü |
| Yıllık izin refahı | Kullandırılmayan izin tazminata eklenir |
| SGK işe giriş | İşe başlamadan önce bildirim zorunlu |

---

## Output Schema

`.devos/hr-ops.json`:
```json
{
  "schema_version": "1.0",
  "payroll_tool": "Bordro365",
  "payroll_day": 1,
  "pto_policy": "fixed",
  "pto_days_year1": 21,
  "review_cycle": "quarterly_check_in + annual_formal",
  "compensation_currency": "TRY",
  "benefits": ["supplemental_health", "meal_card", "equipment_stipend", "learning_budget"],
  "offboarding_checklist_path": "core/process/hr-operations-protocol.md#offboarding"
}
```

---

## Claude Kurallari

- İşe alım teklifi göndermeden önce SGK işe giriş bildirimi tarihini netleştir
- Tazminat değişikliklerinde her zaman hukuki danışmanla teyit et
- Kıdem hesabını yıllık yapıp kaydet (fesih anında sürpriz yaşama)
- Offboarding'de access revocation'ı 24 saat içinde tamamla
- PIP belgesi olmadan involuntary termination yapma
- Çalışan sayısı 30'a ulaşınca iş güvencesi protokolünü hukuk birimiyle gözden geçir
