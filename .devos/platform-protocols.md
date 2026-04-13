---
id: platform-protocols
title: Platform-Specific Protocols
triggers: [platform, platform engineering, internal platform, paved road]
domains: [platform]
taskTypes: [infra-setup, discovery]
weight: 4
---

# Platform-Specific Protocols

## Edge Computing
```
Ne zaman: auth check, geolocation redirect, A/B assignment, bot detection
Nerede: Cloudflare Workers, Vercel Edge Functions, Deno Deploy

Kurallar:
  - Edge'de heavy computation YAPMA (CPU limiti: 50ms)
  - Database call YAPMA (latency)
  - KV store kullan (key-value, ms read)
  - Static asset serve et (CDN)
```

## Serverless
```
Ne zaman: API endpoints, webhooks, cron jobs, image processing
Nerede: AWS Lambda, Vercel Functions, Cloudflare Workers

Kurallar:
  - Cold start minimize et (<1s hedef)
  - Connection pooling (DB connection reuse)
  - Stateless tasarim (state = external store)
  - Timeout: 10s default, max 30s
  - Memory: 256MB default, artir gerekirse
  - Bundle size: kucuk tut (cold start etkisi)
```

## Desktop Apps (Tauri / Electron)
```
Auto-update:
  - Sparkle (macOS) / NSIS (Windows)
  - Update check: app launch + her 6 saatte
  - Staged rollout: %10 → %50 → %100
  - Rollback: onceki version'a donebilme

Code signing:
  - macOS: Apple Developer Certificate + notarization
  - Windows: EV Code Signing Certificate
  - Linux: GPG signature

Distribution:
  - macOS: DMG + App Store (opsiyonel)
  - Windows: MSI/NSIS installer + Microsoft Store (opsiyonel)
  - Linux: AppImage + Flatpak + Snap
```

## Browser Extensions
```
Manifest V3 (Chrome):
  - Service worker (background)
  - Content scripts
  - Popup UI
  - Permissions: minimum gerekli

Review:
  - Chrome Web Store: 1-3 gun
  - Firefox Add-ons: 1-7 gun
  - Auto-update: manifest version bump
```

## IoT / Embedded
```
- MQTT for device communication
- OTA firmware updates (signed, rollback)
- Device provisioning (unique credentials)
- Offline-first (local storage + sync)
- Battery optimization
```

## Claude Kurallari
1. Edge function → max 50ms, no DB call
2. Serverless → stateless, cold start optimize
3. Desktop → auto-update + code signing ZORUNLU
4. Extension → Manifest V3, minimum permissions
