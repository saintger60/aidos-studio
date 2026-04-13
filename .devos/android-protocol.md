---
id: android-protocol
title: Android Protocol
triggers: [android, kotlin, jetpack, android studio, play store, gradle]
domains: [mobile]
taskTypes: [feature]
weight: 6
---

# Android Protocol

## Kotlin/Compose Conventions
- Single-activity architecture with Navigation Compose
- ViewModels scoped to NavBackStackEntry for feature isolation
- `StateFlow<UiState>` + `SharedFlow<UiEvent>` pattern in every ViewModel
- Use `data class` for UiState — always immutable
- Side effects: `LaunchedEffect(key)`, never in `Composable` body directly
- Naming: `XxxScreen.kt`, `XxxViewModel.kt`, `XxxRepository.kt`
- Package by feature: `feature/auth/`, `feature/feed/` — not by layer

## Gradle Config
- Use version catalog (`libs.versions.toml`) — no hardcoded versions in build files
- `buildSrc/` or convention plugins for shared build logic
- Enable `buildFeatures.compose = true` only in modules that need it
- `minSdk`: set per product requirement; `targetSdk`: always latest stable
- `namespace` declared in every `build.gradle.kts`, not in Manifest
- Gradle properties: `org.gradle.jvmargs=-Xmx4g`, `kotlin.incremental=true`

## ProGuard / R8
- Baseline: use `proguard-android-optimize.txt`
- Add rules per library — check official library docs for keep rules
- Never use `-dontwarn **` globally — suppress specific warnings only
- Test release builds locally before every App Store submission
- Keep `mapping.txt` artifact in CI for crash deobfuscation
- Validate with `apkanalyzer dex packages --show-removed`

## Signing
- Store keystore in secure vault (Bitwarden, 1Password, Doppler) — never in repo
- CI: inject via environment variables `KEYSTORE_BASE64`, `KEY_ALIAS`, etc.
- Signing config in `build.gradle.kts` reads from `local.properties` (gitignored)
- Use Google Play App Signing — upload key is separate from signing key
- Rotate upload key annually; document in team wiki

## Permissions & Manifest
- `INTERNET` only if needed; remove unused permissions before release
- Dangerous permissions: request at runtime with rationale dialog
- `<queries>` block: declare intent packages explicitly (Android 11+)
- `android:exported` must be explicit for all components targeting API 31+
- `android:usesCleartextTraffic="false"` in Release manifest
- Manifest merger: use `tools:node="remove"` to strip library-added permissions

## Build Variants
- `debug`: logging enabled, no minify, debug signing
- `staging`: minify enabled, AdHoc equivalent (Firebase App Distribution)
- `release`: minify + shrink + optimize, Play signing

## Claude Kurallari
- `libs.versions.toml` disinda versiyon tanimlama — dogrudan build.gradle kullanma
- ProGuard kurallarini test etmeden release cikarma
- Keystore'u asla repoya ekleme; CI env var'larini kullan
- Yeni permission eklemeden once Play Store policy'yi kontrol et
