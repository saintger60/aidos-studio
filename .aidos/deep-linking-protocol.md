---
id: deep-linking-protocol
title: Deep Linking Protocol
triggers: [deep link, universal link, app link, deferred deep link, branch, url scheme]
domains: [mobile]
taskTypes: [feature]
weight: 5
---

# Deep Linking Protocol

## Universal Links (iOS)
- Host `apple-app-site-association` (AASA) at `https://domain.com/.well-known/apple-app-site-association`
- Content-Type: `application/json` — no `.json` extension in URL
- `applinks` key contains `apps: []` (empty) and `details` array
- Add `Associated Domains` entitlement: `applinks:domain.com`
- CDN must not cache AASA — set `Cache-Control: no-store`
- Test with: `swcutil show --file apple-app-site-association`

## App Links (Android)
- Host `assetlinks.json` at `https://domain.com/.well-known/assetlinks.json`
- Requires SHA-256 fingerprint of release signing cert
- Declare `<intent-filter android:autoVerify="true">` in Manifest
- Test: `adb shell pm get-app-links com.example.app`
- Use Google Search Console to verify ownership

## URI Schemes (Fallback)
- Format: `myapp://path/to/resource?param=value`
- Register in `Info.plist` (iOS) and Manifest `<intent-filter>` (Android)
- URI schemes are not verified — use only as fallback to Universal/App Links
- Never put sensitive tokens in URI scheme URLs (visible in logs/recents)

## Handling in Code
```swift
// iOS — SceneDelegate or App struct
func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    guard let url = userActivity.webpageURL else { return }
    DeepLinkRouter.shared.handle(url)
}
```
```kotlin
// Android — MainActivity
override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    intent.data?.let { DeepLinkRouter.handle(it) }
}
```

## Deferred Deep Links
- Link clicked before app install — link must survive install
- Use Branch.io, AppsFlyer, or Adjust for attribution + deferred routing
- First launch: query SDK for deferred link, route before showing onboarding
- Never roll your own deferred deep link solution

## Branch.io / Adjust Integration
- Initialize SDK before `applicationDidFinishLaunching` returns
- Log deep link events for attribution (install, open, conversion)
- Use Branch Universal Object for sharing links with metadata
- Handle edge case: app opened from Universal Link AND URI scheme — deduplicate

## Testing
- Test on device — simulators don't support Universal Links
- Use `xcrun simctl openurl booted "myapp://path"` for URI schemes on simulator
- Regression test: paste link in Notes app → tap → verify routing
- Test cold start (app not running) and warm start (app backgrounded)

## Claude Kurallari
- AASA dosyasini CDN cache'lememe — her dogrulama tazeden indirilmeli
- SHA-256 fingerprint'i her keystore degisikliginde guncelle
- Deferred deep link icin uçucu SDK'yi init'e al; atlarsan routing bozulur
- URI scheme'e asla auth token koyma
