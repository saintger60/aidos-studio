---
id: security-threat-model
title: STRIDE Threat Model
triggers: [threat model, stride, attack tree, threat modeling, security review, dread]
domains: [security]
taskTypes: [security-review, discovery]
weight: 8
---

# STRIDE Threat Model Protocol

> Guvenlik bir eklenti degil, temel tasarim gereksinimidir.

## Why This Matters

Guvenlik acigi bulduktan sonra kapatmak, bulunmadan once kapatmaktan 100x pahalidir.
Bir breach: veri kaybi, musteri guveni kaybi, KVKK/GDPR cezasi, basin haberleri.
STRIDE, tehdit modellemeyi sistematik hale getirir — "ya saldirirsalar" sorusunu erken sorar.

---

## 1. STRIDE Framework

| Harf | Tehdit | Aciklama | Ornek |
|---|---|---|---|
| **S** | Spoofing | Kimlik sahteciligi | Baska kullanici olarak giris |
| **T** | Tampering | Veri manipulasyonu | API parametresini degistirme |
| **R** | Repudiation | Inkar | "Ben bu islemi yapmadim" |
| **I** | Info Disclosure | Bilgi ifshasi | SQL injection ile veri okuma |
| **D** | Denial of Service | Hizmet engeli | Rate-limit yok, flood saldirisi |
| **E** | Elevation of Privilege | Yetki yukseltme | Normal kullanici admin islemi yapiyor |

---

## 2. Attack Surface Mapping

Her proje icin su yuzeyler listelenmeli:

```
[ ] Kullanici giris noktasi (login, register, forgot password)
[ ] API endpoint'leri (her route icin auth kontrolu)
[ ] Dosya yukleme (upload endpoint — mimetype, size, virus scan)
[ ] Webhook alicilari (imza dogrulamasi var mi?)
[ ] Admin panel (ayri domain/IP kisitlamasi?)
[ ] 3rd party OAuth (token saklama, refresh)
[ ] Veritabani (network erisimi, encryption at rest)
[ ] Environment variables / secret yonetimi
[ ] CDN / static assets (CORS, hotlinking)
[ ] Email gonderm (SPF/DKIM/DMARC, phishing riski)
```

---

## 3. Per-Endpoint Threat Analysis

Her kritik endpoint icin STRIDE tablosu doldurulur:

```
Endpoint: POST /api/payments/charge
| Tehdit | Var mi? | Kontrol | Oncelik |
|--------|---------|---------|---------|
| S: Sahte kullanici istek gonderiyor | Evet | JWT auth zorunlu | Kritik |
| T: Amount parametresi manipule ediliyor | Evet | Server-side dogrulama | Kritik |
| R: Odeme log'u yok | Evet | Audit log zorunlu | Yuksek |
| I: Kart verisi loglanabilir | Evet | PCI-DSS: asla loglama | Kritik |
| D: Flood ile sistemi yorma | Evet | Rate limiting, CAPTCHA | Yuksek |
| E: Normal kullanici admin endpoint'ine erisim | Hayir | RBAC uygulanmis | Dusuk |
```

---

## 4. Trust Boundaries

```
[Kullanici Tarayici]
    |--- HTTPS ---> [CDN/Load Balancer]
                        |--- Internal ---> [App Server]
                                               |--- VPC ---> [Database]
                                               |--- VPC ---> [Cache (Redis)]
                                               |--- HTTPS --> [3rd Party APIs]
```

Her siniri gecen veri: dogrulanmali, temizlenmeli, loglanmali.
Trust boundary'yi gecen her input "guvensiz" kabul edilir.

---

## 5. Compliance Checklist

### KVKK (Kisisel Verilerin Korunmasi Kanunu)
- [ ] Acik riza metni hazirlanmis ve kayitli
- [ ] Aydinlatma metni web sitesinde yayinlanmis
- [ ] Veri envanteri olusturulmus (hangi veri, nerede, kac sure)
- [ ] Veri silme mekanizmasi (right to erasure) calistiyor
- [ ] Veri isleme sozlesmesi (DPA) vendor'larla imzalanmis
- [ ] KVKK ihlal bildirimi sureci tanimlanmis (72 saat)
- [ ] VERBiS'e kayit yapilmis (zorunlu ise)

### GDPR (AB kullanicilari varsa)
- [ ] Cookie consent mekanizmasi uygulanmis
- [ ] Data retention politikasi yazilmis
- [ ] DPO (Data Protection Officer) atanmis (gerekiyorsa)
- [ ] Standard Contractual Clauses (SCC) AB disi transferlerde

### PCI-DSS (Odeme aliniyorsa)
- [ ] Kart verisi asla kendi DB'de saklanmiyor
- [ ] Payment provider SAQ (Self Assessment Questionnaire) doldurulmus
- [ ] HTTPS her yerde zorunlu
- [ ] Kart verileri hicbir log'a yazilmiyor

---

## 6. Security Controls Checklist

### Authentication & Authorization
- [ ] Sifre hashing: bcrypt (cost >= 12) veya argon2
- [ ] JWT: kisa omur (15 dk), refresh token rotation
- [ ] MFA: TOTP veya SMS (yuksek riskli islemler icin zorunlu)
- [ ] Session timeout: aktif olmayan session otomatik sonlanmali
- [ ] RBAC: rol bazli erisim kontrolu uygulanmis
- [ ] Brute-force koruması: account lockout veya CAPTCHA

### Input Validation & Output Encoding
- [ ] Her input server-side dogrulanmis (client-side tek basina yetmez)
- [ ] SQL injection: parametreli sorgular veya ORM
- [ ] XSS: output encoding, CSP header
- [ ] CSRF: token veya SameSite=Strict cookie

### Infrastructure
- [ ] Secrets vault kullaniliyor (AWS Secrets Manager, HashiCorp Vault)
- [ ] .env dosyalari repo'da yok (.gitignore)
- [ ] Network: DB/Cache sadece private subnet'te
- [ ] Dependency scan: npm audit / Snyk CI'da zorunlu

---

## 7. Security Budget

| Aktivite | Ne Zaman | Tahmini Maliyet |
|---|---|---|
| SAST (Static Analysis) | Her commit (CI) | $0 (open-source: Semgrep) |
| DAST (Dynamic Analysis) | Her release | $0-$200/ay (OWASP ZAP) |
| Dependency scan | Her commit | $0 (Snyk free / npm audit) |
| Code security review | Milestone'larda | $500-2.000 (freelance) |
| Penetration test | Yillik / launch oncesi | $3.000-15.000 |
| Bug bounty | Urun olgunlasnca | $0 program kurma + odulller |

---

## 8. Incident Response Prep

```
1. Incident tespiti: Kim bildirim alir? (onceden tanimli on-call)
2. Triyaj: Kritiklik seviyesi belirlenir (P0/P1/P2)
3. Containment: Sistemi izole et, yayilmayi durdur
4. Eradication: Kaynagi bul ve temizle
5. Recovery: Sistemi guvenli sekilde geri getir
6. Post-mortem: 48 saat icinde yazili analiz
7. KVKK/GDPR bildirimi: Gerekiyorsa 72 saat icinde yetkili kuruma
```

---

## 9. Output: .devos/threat-model.json

```json
{
  "project": "string",
  "attack_surfaces": ["string"],
  "stride_analysis": [
    {
      "endpoint": "string",
      "spoofing": { "risk": "high|medium|low|none", "control": "string" },
      "tampering": { "risk": "high|medium|low|none", "control": "string" },
      "repudiation": { "risk": "high|medium|low|none", "control": "string" },
      "info_disclosure": { "risk": "high|medium|low|none", "control": "string" },
      "denial_of_service": { "risk": "high|medium|low|none", "control": "string" },
      "elevation_of_privilege": { "risk": "high|medium|low|none", "control": "string" }
    }
  ],
  "compliance": {
    "kvkk": true,
    "gdpr": false,
    "pci_dss": false
  },
  "security_controls": {
    "auth": "jwt|session|oauth",
    "mfa_enabled": false,
    "secrets_vault": "string",
    "sast_tool": "string",
    "dast_tool": "string",
    "pentest_last_date": "ISO8601"
  },
  "incident_response_owner": "string",
  "last_updated": "ISO8601"
}
```

---

## Claude Kurallari

1. `.devos/threat-model.json` dolmadan auth veya odeme akisi implementasyonu onerme.
2. Her yeni API endpoint icin STRIDE analizi satiri eklemesini iste.
3. Secrets'larin (API key, DB password) kod icinde veya `.env` commit'te gordugunde blokla ve uyar.
4. KVKK compliance checklist eksikse, urun canli ortama cikmadan once tamamlanmasini gerektir.
5. PCI-DSS gerektiren ozellik ekleniyorsa, kart verisi storage'ini engellemek icin architecture review talep et.
6. Incident response sahibi tanimlanmamissa risk olarak isaretli not yaz.
7. Dependency scan CI pipeline'da yoksa, ilk sprint'e eklenmesini talep et.
