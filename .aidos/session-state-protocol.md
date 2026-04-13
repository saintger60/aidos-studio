# Session State Protocol (GAP 5 + GAP 8)

> Her oturum sonunda durum kaydet, her oturum basinda durumu oku.

## .devos/session-state.json

Her oturum sonunda (veya /compact oncesinde) guncellenir:

```json
{
  "lastSession": {
    "timestamp": "2026-04-12T10:30:00Z",
    "lastTaskCompleted": "T3.1.2",
    "lastTaskAttempted": "T3.1.3",
    "status": "paused",
    "blockers": [],
    "openQuestions": ["Odeme entegrasyonu icin Iyzico sandbox key lazim"],
    "workingSummary": "Auth tamamlandi, product CRUD tamamlandi, odeme baslanmadi",
    "brokenThings": [],
    "uncommittedChanges": false
  },
  "sessionLock": {
    "active": false,
    "sessionId": null,
    "startedAt": null
  }
}
```

## Oturum Baslangic Protokolu

Claude Code yeni oturumda basladiginda, CLAUDE.md'deki ilk adimdan ONCE:

```
1. .devos/session-state.json oku (varsa)
2. git status kontrol et — uncommitted degisiklik var mi?
3. Eger uncommitted + baska session'dan → UYAR:
   "Onceki oturumdan kaydedilmemis degisiklikler var.
    Commit edeyim mi yoksa stash mi yapayim?"
4. Session lock al:
   sessionLock.active = true
   sessionLock.sessionId = random UUID
   sessionLock.startedAt = now
5. Kullaniciya ozet ver:
   "Son durum: [workingSummary]
    Siradaki task: [lastTaskAttempted veya next from plan]
    Blocker: [blockers]
    Devam edeyim mi?"
```

## Oturum Bitis Protokolu

Kullanici oturumu kapamadan once veya /compact yapildiginda:

```
1. session-state.json guncelle:
   - lastTaskCompleted
   - lastTaskAttempted  
   - workingSummary (1-2 cumle: ne yapildi)
   - blockers (varsa)
   - openQuestions (varsa)
   - uncommittedChanges (git status)
2. Session lock birak:
   sessionLock.active = false
3. context-map guncelle: npm run context:update
```

## Claude Kurallari
1. Yeni oturum → ONCE session-state.json oku
2. Uncommitted changes + baska session → DURDUR, kullaniciya sor
3. Oturum sonunda → session-state.json guncelle
4. /compact oncesinde → session-state.json guncelle
5. Session lock aktifken baska session → UYAR
