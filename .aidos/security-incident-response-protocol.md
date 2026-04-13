---
id: security-incident-response-protocol
title: Security Incident Response
triggers: [incident response, security incident, breach, ir plan, containment, forensics, sir, security breach]
domains: [security]
taskTypes: [security-review, audit]
weight: 8
---

# Security Incident Response Protocol

> Ops incident yonetimi "servis duser, geri getir" diyor.
> Security incident yonetimi "veri sizintisi var, yasal yukumluluklerin baslar" diyor.
> Bunlar farkli seyler. Karistirma.

## Ne Zaman Tetiklenir

- Unauthorized access detected (brute force + successful login)
- Data breach confirmed (database dump, credential leak)
- Malicious code execution (compromised dependency, supply chain)
- Customer PII exposed (accidentally veya deliberate)
- Ransomware / wiper
- Insider threat (calisan yanlis niyetli erisim)

## 6 Fazli Response

```
1. PREPARATION      (surekli)   Hazir olma
2. IDENTIFICATION   (0-1 saat)  Saldiri var mi netlestir
3. CONTAINMENT      (1-4 saat)  Yayilmayi durdur
4. ERADICATION      (4-24 saat) Tehditi temizle
5. RECOVERY         (1-7 gun)   Geri getir
6. LESSONS LEARNED  (1-2 hafta) Post-mortem + iyilestirme
```

## Faz 1: Preparation (Surekli)

```
Hazir olanlar:
  ✓ CSIRT (Computer Security Incident Response Team) tanimli
  ✓ Escalation matrix yazili
  ✓ Legal counsel temas bilgisi hazir
  ✓ Customer notification template hazir
  ✓ Forensic tools kurulu (olay ani icin)
  ✓ Playbook'lar yazili (common scenarios)
  ✓ Backup + restore test edilmis (son 30 gun)
```

## Faz 2: Identification (0-1 Saat)

### Sinyaller
```
Automated:
  - Intrusion detection alert (WAF, SIEM)
  - Anomalous login patterns (login from new country)
  - Data exfiltration alert (large DB query outside hours)
  - Failed authentication spike
  - Dependency vulnerability (Snyk/Dependabot critical)

Manual:
  - Customer bildirisi ("hesabim hacklendi")
  - Calisan suphesi
  - Security researcher disclosure
  - Bug bounty report
```

### Ilk 15 Dakikada
```
1. Olayi logla (timestamp, kaynak, kim tespit etti)
2. Severity ata (S0/S1/S2/S3)
3. CSIRT'a bildir (Slack #security-incident channel)
4. Incident commander ata (tek kisi, tum koordinasyonu yapar)
5. Forensic snapshot al (database, logs, server state)
```

### Severity Matrix
```
S0 CRITICAL:
  - Confirmed data breach
  - Active intrusion
  - Ransomware
  Response: tum ekip, 1 saat icinde
  Notification: CEO + legal

S1 HIGH:
  - Suspected unauthorized access
  - PII at risk
  - Critical vulnerability in production
  Response: security lead, 4 saat icinde
  Notification: CTO + security lead

S2 MEDIUM:
  - Policy violation
  - Non-critical vulnerability
  - Failed attack attempts
  Response: 24 saat icinde
  Notification: security lead

S3 LOW:
  - Information disclosure without impact
  - Suspicious behavior
  Response: 1 hafta icinde
  Notification: log for review
```

## Faz 3: Containment (1-4 Saat)

### Anlik Aksiyonlar
```
1. Etkilenen hesaplar disable (admin, kullanici)
2. Compromised credentials rotate (secrets, API keys, DB passwords)
3. Saldirgan IP'leri blockle (firewall, WAF)
4. Suspicious sessions kill
5. Backup integrity verify (saldirgan backup'lari bozmus olabilir)
6. Network segmentation (etkilenen service'i izole)
7. Read-only mode (write operations durdur, read devam)
```

### KARIST IRMA
```
DON'T:
  ✗ Server'i hemen sil (forensic data kaybi)
  ✗ Logs'u temizle (evidence)
  ✗ Saldirgana "seni yakaladim" mesaji gonder
  ✗ Sosyal medyada tartis (legal risk)

DO:
  ✓ Forensic snapshot al
  ✓ Logs'u preserve et (separate immutable store)
  ✓ Stakeholder'lara durum raporu (15 dk'da bir)
  ✓ Legal counsel'a haber ver (72 saat sayaci basliyor!)
```

## Faz 4: Eradication (4-24 Saat)

```
1. Root cause analysis (nasil girdiler?)
2. Tum saldirgan artifact'lari temizle (backdoors, scheduled tasks, cron jobs)
3. Tum credentials rotate (paranoid mode)
4. Patch guvenlik acigi (vendor, OSS update)
5. Harden the attack vector (new WAF rule, stronger auth)
6. Scan for persistence mechanisms
7. Third-party notification (eger vendor'dan girdilerse)
```

## Faz 5: Recovery (1-7 Gun)

```
1. Clean systems'i production'a geri al
2. Monitoring yogunlugu artir (72 saat heightened alert)
3. Musteri bildirimi gonder (gerekliyse)
4. Service level geri getir (rate limits normale don)
5. Credential'lari musterilere reset ettir (zorunluysa)
```

## Faz 6: Lessons Learned + Compliance

### GDPR/KVKK Breach Notification (72 Saat)

```
Eger personal data acildi ise:
  ZORUNLU: 72 saat icinde:
    - Turkey KVKK Kurulu'na bildir
    - EU kullanicilari varsa DPA'lara bildir
    - Etkilenen kullanicilara bildir (eger yuksek risk)

Rapor icermeli:
  - Ihlalin niteligi
  - Yaklasik kisi sayisi
  - Etkilenen veri kategorileri
  - Olasi sonuclar
  - Alinan tedbirler
  - DPO iletisimi (varsa)
```

### Customer Notification Template

```markdown
Subject: Onemli: Hesap Guvenliginiz Hakkinda

Degerli [Customer],

[Tarihte] guvenlik olayinin farkinda olduk ve kullanicilarimizin bir 
kismini etkiledigini tespit ettik. Siz de etkilenen kullanicilar arasindasiniz.

Ne oldu:
[1-2 cumleyle, genel tabirlerle — teknik detay gereksiz]

Hangi verileri etkiledi:
- [liste — sadece gerceklesen]

Ne yapmadik (guvende kalan):
- [liste — rahatlatici bilgi]

Sizin yapmaniz gerekenler:
1. Sifrenizi degistirin (linke tiklayin)
2. 2FA'yi aktif edin
3. Son aktivitelerinizi kontrol edin
4. Supheli bir sey gorurseniz destek@example.com

Biz ne yaptik:
- Olayin tespit edildigi an aciklikaran gelir kapandi
- Etkilenen sistemler temizlendi
- Guvenligi artirdik

Bize ulasmak icin: security@example.com

Ozur dileriz,
[Company Name] Security Team
```

### Post-Mortem (1-2 Hafta)

```markdown
# Security Incident Post-Mortem — [Date]

## Özet
[2-3 cumle ne oldugu]

## Timeline
- HH:MM: First detection
- HH:MM: CSIRT notified
- HH:MM: Containment started
- ...

## Root Cause
[Detayli teknik aciklama]

## Impact
- Users affected: [count]
- Data types exposed: [list]
- Duration: [time]
- Financial impact: [estimated]

## What Went Well
- Detection was fast
- CSIRT response was organized
- Legal notified quickly

## What Went Wrong
- WAF rules insufficient
- Logs rotation too aggressive (lost evidence)
- Customer notification delayed by 4 hours

## Action Items
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Implement WAF rule X | @sec | 2 weeks | open |
| Extend log retention to 90d | @ops | 1 week | open |
| Pentest | @ciso | 1 month | open |

## Lessons Learned
[Bir sonraki olayda ne farkli yapacagiz]
```

## Regulatory Yukumlulukler (Turkey)

```
KVKK:
  - 72 saat icinde Kurul bildirimi
  - Etkilenen veri sahiplerine "en kisa surede"
  - Website'de duyuru (gerekliyse)

E-Ticaret Kanunu:
  - Musterilere bildirim

Mesleki yukumlulukler:
  - Finans sektoru: BDDK + TCMB bildirim
  - Saglik: Saglik Bakanligi
  - Telekom: BTK

Internat ional (eger EU/US kullanicilari varsa):
  - GDPR: 72 saat ICO/DPA notification
  - HIPAA (US healthcare): 60 gun HHS notification
  - State laws: varies (CA, NY, etc.)
```

## Pre-Prepared Assets (Hazirda Durmali)

```
.devos/security/
  ├── incident-contacts.json        # Legal, CSIRT, DPO, board
  ├── customer-notification.md      # Template (yukarida)
  ├── regulatory-notification.md    # KVKK/GDPR template
  ├── press-statement.md             # Press release template (S0 sadece)
  ├── runbooks/
  │   ├── data-breach.md
  │   ├── credential-compromise.md
  │   ├── ransomware.md
  │   ├── ddos.md
  │   └── insider-threat.md
  └── pentest-history.json           # Onceki pentest sonuclari
```

## Claude Kurallari

1. Security incident → ops incident-management'tan FARKLI protokol kullan
2. S0/S1 incident → legal counsel'a HEMEN bildirim (72 saat KVKK sayaci)
3. Logs'u TEMIZLEME, forensic snapshot al
4. Customer bildirisi gerekli ise 72 saati gecirme
5. Root cause bulunmadan recovery'ye GECME
6. Post-mortem zorunlu, action item'larin sahipleri olsun
7. Pentest yilda en az 1 kez yap (enterprise: quarterly)
