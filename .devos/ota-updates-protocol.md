---
id: ota-updates-protocol
title: OTA Updates Protocol
triggers: [ota, over the air, codepush, expo update, react native update, app update]
domains: [mobile]
taskTypes: [feature, infra-setup]
weight: 5
---

# OTA Updates Protocol

## When to Use OTA vs Store Release
| Change Type | OTA OK? |
|---|---|
| JS/TS logic, styles, copy | Yes |
| New native module/pod/gradle dep | No — store release required |
| Binary changes, Swift/Kotlin code | No |
| Config changes (push certs, etc.) | No |
| Bug fix in JS layer | Yes — use staged rollout |

## CodePush (React Native)
- Separate deployment keys per environment: `Staging`, `Production`
- Never push to Production without Staging validation (min 24h soak)
- Mandatory update only for critical security fixes
- Rollback: `appcenter codepush rollback MyApp Production`
- Check update on app resume, not just launch: `AppState` listener

```js
// Recommended update mode
codePush.sync({ updateDialog: false, installMode: codePush.InstallMode.ON_NEXT_RESUME });
```

## Expo EAS Updates
- Use `eas update` with `--branch` mapping to runtime versions
- `app.json` → `runtimeVersion: { policy: "sdkVersion" }` for managed workflow
- Channel strategy: `development`, `preview`, `production`
- Rollout: push to `preview` channel first; promote with `eas channel:edit`
- Never update `sdkVersion` without a store submission

```bash
eas update --branch production --message "fix: crash on login screen"
```

## Staged Rollout
- Start at 10% → 25% → 50% → 100%
- Gate each step on crash-free rate > 99.5% (Sentry/Crashlytics)
- Pause rollout immediately if error rate spikes > baseline + 2x
- Document rollout percentage in release notes

## Rollback Strategy
- Keep last 3 good bundles tagged in deployment
- Automated rollback: if crash-free rate drops below threshold within 1h of update
- Manual rollback command: always documented in runbook
- Notify users on forced rollback if UX is affected

## Version Compatibility
- OTA bundle must be compatible with current native binary version
- Use `runtimeVersion` / `targetBinaryVersion` to scope updates
- Pin OTA update to binary version range: `"~1.2.0"` (CodePush pattern)
- Reject bundles targeting deprecated native APIs

## Monitoring
- Track: download rate, install rate, crash-free users per bundle
- Alert on: install rate < 80% within 2h (network/compat issue)
- Dashboard: App Center Analytics or Expo Insights

## Claude Kurallari
- Native kod degisikligini OTA ile gonderme — store review sart
- Production push oncesi Staging'de en az 1 saat bekle
- Rollback mekanizmasini her proje icin dokumante et
- `targetBinaryVersion`'i her store release'de guncelle
