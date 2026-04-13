---
id: stakeholder-raci-protocol
title: Stakeholder Map + RACI
triggers: [raci, stakeholder, stakeholder map, ownership, responsibility matrix]
domains: [process, governance]
taskTypes: [discovery, docs]
weight: 4
---

# Stakeholder Map + RACI Matrix Protocol

> Kimin ne kararini verdigi belli degilse, hicbir karar dogru verilmez.

## Why This Matters

"Kim onaylamaliydi?" sorusu, proje bittikten sonra sorulursa artik cok gec.
RACI matrisi, sorumluluklari kodlamadan once yaziya doker.
Belirsiz sorumluluk = tekrarlanan is, kacirilan son tarihler, "ben bilmiyordum" aciklamalari.

---

## 1. RACI Tanimi

| Harf | Anlam | Aciklama |
|---|---|---|
| **R** | Responsible (Yapan) | Isi fiilen yapan kisi. Birden fazla olabilir. |
| **A** | Accountable (Sorumlu) | Sonuctan hesap veren kisi. Sadece BIR kisi. |
| **C** | Consulted (Danisilan) | Gorusu alinacak kisi. Iki yonlu iletisim. |
| **I** | Informed (Bilgilendirilen) | Sonuctan haberdar edilecek kisi. Tek yonlu. |

**Altin kural:** Her aktivitede tam olarak bir (1) A olmali.
Iki A = hesap verebilirlik yok. Sifir A = karar verilmez.

---

## 2. Stakeholder Tipleri

### Internal Stakeholders
- **Sponsor / Exec**: Butce ve stratejik karar sahibi. Nadiren C veya I.
- **Product Manager (PM)**: Roadmap, onceliklendirme. Cogunlukla A.
- **Tech Lead**: Mimari, teknik karar. R veya A teknik konularda.
- **Designer (UX/UI)**: Kullanici deneyimi kararlari. R tasarim islerinde.
- **DevOps / Infra**: Deployment, guvenlilirlik. R operasyonel konularda.
- **QA / Test**: Kalite kontrol. R test aktivitelerinde.
- **Finance**: Butce onay. C veya A maliyet kararlarinda.
- **Legal / Compliance**: Hukuki uyumluluk. C veya A legal konularda.

### External Stakeholders
- **End Users**: Urun kullanicilari. Nadiren C (user research).
- **Enterprise Clients**: B2B musteriler. I veya C ozellik kararlarinda.
- **Regulators**: KVKK, BTK vb. Sadece I (compliance raporlari).
- **Vendors / Partners**: 3rd party entegrasyonlar. C teknik konularda.

---

## 3. RACI Matrix Template

```
Aktivite / Karar      | Sponsor | PM | Tech Lead | Designer | DevOps | Legal | Finance
----------------------|---------|----|-----------|-----------|---------|----|--------
Roadmap onaylama      |   A     | R  |     C     |     C     |    I   |  I |   C
Mimari karar          |   I     | C  |     A     |     I     |    R   |  I |   I
UI/UX onaylama        |   I     | A  |     C     |     R     |    I   |  I |   I
Fiyatlandirma         |   A     | R  |     I     |     I     |    I   |  C |   R
Deployment onay       |   I     | I  |     A     |     I     |    R   |  I |   I
KVKK uyumluluk        |   C     | I  |     C     |     I     |    I   |  A |   I
Vendor sozlesmesi     |   C     | I  |     C     |     I     |    I   |  C |   A
Incident response     |   I     | I  |     A     |     I     |    R   |  I |   I
```

---

## 4. Stakeholder Per-Decision Map

Her kritik karar icin soru seti:

```
Karar: [Karar basligini yaz]
1. Bu karari kim uygulayacak? (R)
2. Bu karardan kim hesap verecek? (A) — tek kisi
3. Kimin gorusunu almak gerekiyor? (C) — liste
4. Kimin bilgilendirilmesi gerekiyor? (I) — liste
5. Karar deadline: [tarih]
6. Karar nasil belgelenecek? [kanal]
```

---

## 5. Decision Framework

### Karar Seviyeleri

| Seviye | Ornek | Kim Karar Verir | Zaman |
|---|---|---|---|
| Operasyonel | Hangi kutuphaney kullanacagiz? | Tech Lead | < 1 gun |
| Taktik | Q2 roadmap onceligi | PM + Sponsor | < 1 hafta |
| Stratejik | Yeni piyasaya giris | C-suite | < 1 ay |
| Kriz | Uretimde ciddi hata | On-call + Tech Lead | < 1 saat |

### Konsensus vs. Consultant

Konsensus gerektiren: Mimari degisiklik, pricing modeli, yeni piyasa.
Tek kisi karari: Gunluk teknik secimler, deployment zamanlama.

---

## 6. Escalation Path

```
Seviye 1: Developer → Tech Lead (< 4 saat)
Seviye 2: Tech Lead → PM (< 1 gun)
Seviye 3: PM → Sponsor/Exec (< 2 gun)
Seviye 4: Exec → Board (gerekirse)
```

**Eskalasyon kurali:** Eskalasyon yapmadan once yazili olarak belge. "Sozlu soylemistim" gecersiz.

---

## 7. Communication Cadence

| Toplanti | Katilimcilar | Siklik | Sure | Cikti |
|---|---|---|---|---|
| Daily Standup | Dev + PM | Her gun | 15 dk | Blocker'lar |
| Sprint Review | Takim + Sponsor | 2 haftada | 1 saat | Demo + Kabul |
| Stakeholder Update | PM + Sponsor + Key stakeholders | Haftalik | 30 dk | Durum raporu |
| Quarterly Review | Tum stakeholders | 3 ayda | 2 saat | Roadmap guncelleme |
| Incident Debrief | Tech + PM + Ops | Incident sonrasi | 1 saat | Post-mortem |

---

## 8. Output: .devos/stakeholders.json

```json
{
  "project": "string",
  "stakeholders": [
    {
      "id": "string",
      "name": "string",
      "role": "sponsor|pm|tech_lead|designer|devops|legal|finance|user|vendor",
      "contact": "string",
      "availability": "always|business_hours|async_only",
      "escalation_level": 1
    }
  ],
  "raci_matrix": [
    {
      "activity": "string",
      "responsible": ["stakeholder_id"],
      "accountable": "stakeholder_id",
      "consulted": ["stakeholder_id"],
      "informed": ["stakeholder_id"]
    }
  ],
  "escalation_path": [
    { "level": 1, "from": "stakeholder_id", "to": "stakeholder_id", "sla_hours": 4 }
  ],
  "communication_cadence": [
    { "meeting": "string", "participants": [], "frequency": "string", "output": "string" }
  ],
  "last_updated": "ISO8601"
}
```

---

## Claude Kurallari

1. `.devos/stakeholders.json` dolmadan hicbir onay gerektiren karar adimlari planlama.
2. Her RACI aktivitesinde tek bir A oldugunu dogrula — iki A varsa uyar.
3. Kritik kararlar (mimari, pricing, legal) icin C listesi bos birakilamaz.
4. Eskalasyon yolu tanimlanmamissa risk olarak isaretli yaz.
5. PM veya Tech Lead atanmamissa proje baslangicindan once talep et.
6. Communication cadence'da "quarterly review" en uzun aralik olmali — daha seyrek kabul etme.
7. Vendor ve legal stakeholder'lar, sozlesme veya compliance aktivitelerinde mutlaka C veya A olarak yer almali.
