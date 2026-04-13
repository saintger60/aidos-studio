---
id: legal-package-protocol
title: Legal Package Protocol
triggers: [legal, tos, terms of service, privacy policy, dpa, contracts, legal review]
domains: [compliance, governance]
taskTypes: [docs, security-review]
weight: 5
---

# Legal Package Protocol

> Hukuki yapi olmadan ticaret yapilmaz. Sozlesme olmadan koruma da olmaz.

## Why This Matters

Hukuki belgeler sikici gorunur, ta ki gerekleri ortaya cikana kadar:
bir kullanici veri silinmesi talep eder, bir rakip fikir mirasini iddia eder,
bir odeme itiraz edilir. Bu protokol o anlar gelmeden yapilmasi gerekenleri listeler.

---

## 1. Zorunlu Hukuki Belgeler

### Kullaniciya Yonelik (Urun Canli Olmadan Hazir Olmali)

| Belge | Amac | Kim Hazirlar |
|---|---|---|
| Terms of Service (Kullanim Sartlari) | Kullanim kurallari, yasak fiiller, hesap kapatma | Avukat veya sablondan uyarlanir |
| Privacy Policy (Gizlilik Politikasi) | Hangi veri toplanir, nasil kullanilir, kim ile paylasir | Avukat — KVKK/GDPR bazli |
| Cookie Policy | Hangi cookie'ler kullanilir, tercih secenegi | GDPR consent aracina baglanir |
| KVKK Aydinlatma Metni | Turkiye zorunlu, veri sorumlusu bilgileri | Avukat — KVKK Md. 10 |
| Data Processing Agreement (DPA) | SaaS vendor'larla imzalanir | Avukat veya vendor sablonu |

### Sirkete Yonelik (Operasyon Oncesi)

| Belge | Amac |
|---|---|
| Kurucu sozlesmesi | Hisse dagilimi, karar mekanizmasi, ayrilma sartlari |
| Calisma sozlesmesi | Iscinin gelistirdigi kodun sirket mulkiyetinde oldugu |
| Freelancer/subcontractor sozlesmesi | IP devri, gizlilik, teslimat sartlari |
| NDA (Non-Disclosure Agreement) | Ortak, musteri, aday gorusmeleri icin |
| SLA (Service Level Agreement) | Enterprise musteri taahhutu |

---

## 2. Sirket Kurulumu

### Turkiye'de Sirket Turu Secimi

| Tur | Asgari Sermaye | Ortak | Ne Zaman |
|---|---|---|---|
| Sahis Isletmesi | Yok | Tek kisi | Kucuk freelance, test |
| Limited Sirket (Ltd.) | 10.000 TL | 1-50 ortak | Standart SaaS startup |
| Anonim Sirket (A.S.) | 50.000 TL | Min 1 | Yatirim alinacaksa |

**Tavsiye:** Urun gelir uretmeye baslamadan Limited Sirket kur.
Sahis olarak calismak: vergi ve sosyal guvenlik karmasikligi, kisisel sorumluluk.

### Gerekli Islemler
- [ ] Vergi levhasi (vergi dairesi)
- [ ] Ticaret sicil kaydı (ticaret odasi)
- [ ] SGK isyeri tescili (calisanlar icin)
- [ ] Banka hesabi (kurumsal)
- [ ] E-imza / Mali muh baglantisi (e-fatura icin)

---

## 3. IP Ownership (Fikir Mirasinin Sahipligi)

### Kodun Sahipligi

```
Senaryo: Sirket icin yazan developer
Kural: Is sozlesmesinde "calismaya bagli eserler sirket mulkudur" maddesi olmali.
Yoksa: Developer teorik olarak kodun sahibi olabilir.
```

```
Senaryo: Freelancer veya ajans
Kural: Sozlesmede acik "IP devri" maddesi zorunlu.
Yoksa: Freelancer kodun sahibi kalir, yalnizca kullanim hakki verir.
```

### Kullanici Urettigi Icerik (UGC)

Terms of Service'te acikca belirtilmeli:
- Kullanici icerigi kimin mulku? (genelde kullanicinin kalir)
- Sirkete ne kadar lisans veriliyor? (platform icinde gosterme, index etme)
- DMCA / icerik kaldirilma sureci nedir?

---

## 4. Vendor Contract Review

Her 3rd party servis icin kontrol edilmeli:

```
[ ] Veri nerede saklanir? (Turkiye, AB, ABD?) — KVKK uyumu
[ ] DPA imzalandi mi?
[ ] Fiyat degisikligi bildirimi kac gun onceden?
[ ] Vendor iflas ederse veri ne olur?
[ ] Service downtime SLA nedir? Ceza var mi?
[ ] Veri tasinabilirlik (data portability) var mi?
[ ] Vendor lock-in ne kadar derin?
```

Kritik vendor'lar (DB, odeme, auth): mutlaka hukuki gozden gecirmeden imzalanmali.

---

## 5. Dispute Resolution

Terms of Service'te mutlaka yer almali:

```
Yetki alani: [Ulke/sehir] mahkemeleri yetkilidir.
Hukuk: Turkiye Cumhuriyeti Hukuku uygulanir.
Arbitrasyon: Opsiyonel — Istanbul Tahkim Merkezi (ISTAC)
Dil: Turkce (AB kullanicilari icin ayrıca Ingilizce)
Bildirim suresi: [X] gun onceden yazili bildirim
```

**B2B vs B2C farki:** Tuketiciler icin (B2C) Tuketici Mahkemesi yetkisi kaldirilamamaz.

---

## 6. Regulatory Review

### E-Ticaret Mevzuati (Turkiye)
- [ ] 6563 sayili E-Ticaret Kanunu uyumu
- [ ] Mesafeli satıs sozlesmesi (cayma hakki, 14 gun)
- [ ] Elektronik ticaret bilgi gereksinimleri (adres, vergi no web sitesinde)
- [ ] Fatura/makbuz gonderme yukumlulugu

### Tuketici Haklari
- [ ] 6502 sayili Tuketicinin Korunmasi Kanunu
- [ ] Cayma hakki: 14 gun icinde sebepsiz iade
- [ ] Devre mülk / abonelik: yenileme bildirimi zorunlu
- [ ] Yasakli klozlar: TOS'ta tuketici aleyhine tek tarafli degisiklik

### KVKK Spesifik
- [ ] VERBiS kaydı (50+ calisanli veya yillik 25M+ TL ciro)
- [ ] Veri isleme envanteri
- [ ] Yurt disi veri aktarimi izni (KVKK Md. 9)

---

## 7. OSS License Compliance

Her kullanilan acik kaynak kutuphanenin lisansi kontrol edilmeli:

| Lisans | Ticari Kullanim | Kaynak Paylasimi Zorunlu | Risk |
|---|---|---|---|
| MIT | Serbest | Hayir | Dusuk |
| Apache 2.0 | Serbest | Hayir | Dusuk |
| GPL v2/v3 | Kisitli | Evet (copyleft) | Yuksek |
| LGPL | Serbest (link) | Hayir (dinamik) | Orta |
| AGPL | Cok kisitli | Evet (network de) | Cok Yuksek |
| Commercial | Lisans gerekli | — | Sozlesmeye gore |

**Kural:** GPL/AGPL lisansli bagimliligi ticari urun icinde kullanmadan once hukuk goruse.

---

## 8. Ne Zaman Avukat Tutulmali?

Mutlaka avukat ile calisilmali:
- Yatirim gorusmesine girilmeden once (term sheet analizi)
- Enterprise sozlesme imzalanmadan once (>$10K anlasmalar)
- KVKK belgelerini hazirlarkrken (ceza riski yuksek)
- Calisma sozlesmesi ve IP devri maddelerinde
- Veri ihlali oldugunda (bildirim suresi var)
- App stores'a yuklemeden once (Apple/Google sozlesme degisiklikleri)

---

## 9. Output: .devos/legal-checklist.json

```json
{
  "project": "string",
  "legal_entity": {
    "type": "sahis|limited|anonim|yok",
    "registration_date": "ISO8601",
    "tax_id": "string",
    "trade_registry_no": "string"
  },
  "documents": {
    "terms_of_service": { "status": "draft|review|published", "last_updated": "ISO8601" },
    "privacy_policy": { "status": "draft|review|published", "last_updated": "ISO8601" },
    "cookie_policy": { "status": "draft|review|published", "last_updated": "ISO8601" },
    "kvkk_aydinlatma": { "status": "draft|review|published", "last_updated": "ISO8601" },
    "dpa_with_vendors": { "status": "pending|partial|complete", "vendors_covered": [] }
  },
  "compliance": {
    "kvkk": { "verbis_registered": false, "data_inventory_done": false },
    "gdpr": { "applicable": false, "dpo_assigned": false },
    "ecommerce_law": { "applicable": false, "withdrawal_right_implemented": false },
    "pci_dss": { "applicable": false, "saq_completed": false }
  },
  "oss_licenses": [
    { "library": "string", "license": "string", "risk": "low|medium|high" }
  ],
  "lawyer_engaged": false,
  "lawyer_contact": "string",
  "last_updated": "ISO8601"
}
```

---

## Claude Kurallari

1. `.devos/legal-checklist.json` dolmadan urun canli ortam planlamasi yapma.
2. `terms_of_service` veya `kvkk_aydinlatma` "published" degilse, canli ortam onay adimini blokla.
3. GPL/AGPL lisansli bagimliligi kod tabanina ekleme onerisini hukuk gorusu uyarisiyla yap.
4. Freelancer/ajans sozlesmesinde IP devri maddesi yoksa uyar.
5. Enterprise sozlesme ($10K+) imzalanmadan once avukat incelemesini zorunlu kilacak not birak.
6. KVKK ihlali oldugunda (veri sizintisi) 72 saatlik bildirim surecini hatarlat.
7. "Simdilik TOS olmadan calisiriz" talebini kabul etme — en azindan taslak yayinlanmis olmali.
