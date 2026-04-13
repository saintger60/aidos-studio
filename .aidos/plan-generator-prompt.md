# Plan Generator Prompt

> Bu prompt Claude Code'un plan.json olusturmasi icin kullanilir.
> Kullanici "plan olustur" veya yeni proje istediginde bu prompt tetiklenir.

## Trigger
Kullanici su ifadelerden birini kullandiginda:
- "plan olustur"
- "plan yap"
- "yeni ozellik ekle"
- "su projeyi yap"
- Veya henuz plan.json yoksa ve buyuk bir gorev istediginde

## Execution

### 1. Gereksinim Analizi
Kullanicinin istedigi seyi analiz et:
- Ne yapilacak? (ozellikler listesi)
- Hangi platform? (web, mobile, api, desktop)
- Hangi olcek? (prototype, mvp, growth, enterprise)

### 2. plan.json Olustur
.devos/plan-schema.json formatina uygun plan.json olustur:

```json
{
  "version": "1.0",
  "project": {
    "name": "devos.config.json'daki projectName",
    "description": "kullanicinin istedigi seyin ozeti",
    "domain": "proje alani",
    "targetUsers": "hedef kullanicilar"
  },
  "platforms": ["devos.config.json'dan"],
  "stack": {
    "web": {
      "framework": "devos.config.json'dan",
      "language": "devos.config.json'dan",
      "adapter": "devos.config.json'dan"
    }
  },
  "architecture": {
    "pattern": "layered",
    "repoStrategy": "monorepo",
    "database": { "type": "secilen db" },
    "auth": { "strategy": "secilen auth" }
  },
  "epics": [...]
}
```

### 3. Epic/Story/Task Kurallari

**E1 her zaman Setup olur:**
```json
{
  "id": "E1",
  "title": "Project Setup",
  "priority": "critical",
  "stories": [{
    "id": "S1.1",
    "title": "Initialize project",
    "tasks": [
      { "id": "T1.1.1", "title": "Install dependencies", "type": "setup" },
      { "id": "T1.1.2", "title": "Configure environment", "type": "config" },
      { "id": "T1.1.3", "title": "Setup database", "type": "setup", "dependsOn": ["T1.1.1"] }
    ]
  }]
}
```

**Her story en az 1 test task'i icermeli:**
```json
{ "id": "T2.1.5", "title": "Auth unit tests", "type": "test", "dependsOn": ["T2.1.3"] }
```

**Task tipleri:**
- `setup`: Proje kurulum, dependency install
- `config`: Konfigurasyon, env degiskenleri
- `feature`: Is mantigi implementasyonu
- `api`: API endpoint
- `ui`: UI component/sayfa
- `test`: Test yazma
- `docs`: Dokumantasyon

**Dependency kurallari:**
- `setup` task'lari bagimsiz (veya baska setup'a bagli)
- `api` task'lari `setup`'a bagli
- `ui` task'lari ilgili `api`'ye bagli
- `test` task'lari test ettigi koda bagli
- Farkli platform task'lari bagimsiz (web login != mobile login)

### 4. Kullaniciya Goster
Plan'i ozetleyerek goster:
```
Plan: ProjeAdi
  E1 Setup (3 task)
  E2 Auth (5 task)
  E3 Products (7 task)
  E4 Polish (3 task)
  Toplam: 18 task, 4 epic

Onayliyor musun?
```

### 5. Onay Sonrasi
1. plan.json'i root'a yaz
2. .devos/checkpoint.json olustur (bos)
3. Ilk task'i calistirmaya basla (Adim 3'e gec)

## ONEMLI
- Plan'i ASLA kullanici onayi olmadan calistirma
- Her epic max 10 task icersin (fazlaysa bol)
- Task title'lari kisa ve aciklayici olsun
- `estimatedFiles` degerini dogru ver (token budget icin)
