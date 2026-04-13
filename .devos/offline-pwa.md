---
id: offline-pwa
title: Offline-First & PWA Protocol
triggers: [offline, pwa, service worker, offline first, installable, workbox, manifest]
domains: [frontend, infrastructure]
taskTypes: [feature]
weight: 6
---

# Offline-First & PWA Protocol

## Offline Strategy

### Tier 1: Graceful Degradation (minimum)
```
Network yokken:
- Kullaniciya bildir ("Cevrimdisi moddasiniz")
- Mevcut cache'li icerik gosterilir
- Yazma islemleri kuyruga alinir
- Network dondugunde kuyruk islenir
```

### Tier 2: Offline-First (tavsiye)
```
- Tum okuma islemleri local cache'den
- Yazma islemleri local'e + background sync
- Conflict resolution stratejisi (last-write-wins veya merge)
- Sync status indicator (synced / pending / conflict)
```

## PWA Checklist (Web)
```
- [ ] manifest.json (name, icons, theme_color, start_url)
- [ ] Service worker (cache strategy)
- [ ] Offline fallback page
- [ ] Install prompt (beforeinstallprompt)
- [ ] App icons (192x192, 512x512)
- [ ] Splash screen
- [ ] HTTPS ZORUNLU
```

## Cache Strategy
```
Static assets (JS, CSS, images):  Cache First
API responses (read):              Network First, fallback cache
API responses (write):             Network Only, queue if offline
HTML pages:                        Stale While Revalidate
User data:                         IndexedDB + background sync
```

## Mobile Offline (React Native / Flutter)
```
- AsyncStorage / SharedPreferences icin wrapper
- SQLite icin offline-first data layer
- Network status listener (NetInfo / connectivity)
- Queue manager icin background sync
- Conflict resolution UI (manual merge option)
```
