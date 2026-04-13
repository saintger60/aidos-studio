---
id: ios-protocol
title: iOS Protocol
triggers: [ios, swift, xcode, app store, swiftui, apple, tvos, watchos]
domains: [mobile]
taskTypes: [feature]
weight: 6
---

# iOS Protocol

## Swift/SwiftUI Conventions
- Use `@Observable` (Swift 5.9+) over `ObservableObject` for new code
- Prefer `async/await` over Combine for async flows
- File naming: `FeatureView.swift`, `FeatureViewModel.swift`, `FeatureService.swift`
- Group by feature, not by type: `Features/Auth/`, `Features/Feed/`
- Mark `@MainActor` on ViewModels; isolate background work with `Task.detached`
- Use `private(set)` — never expose mutable state directly
- Avoid `AnyView` — prefer `@ViewBuilder` with concrete types

## Xcode Project Structure
- Use `.xcconfig` files for build settings — never edit in GUI directly
- One target per environment: `Debug`, `Staging`, `Release`
- Enable `SWIFT_STRICT_CONCURRENCY = complete` in new projects
- Set `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in xcconfig, not Xcode
- Use SPM for dependencies — no CocoaPods unless unavoidable
- `.gitignore`: exclude `*.xcuserstate`, `DerivedData/`, `.DS_Store`

## Entitlements & Info.plist
- Keep entitlements minimal — request only what's shipped
- Per-environment entitlements: `App-Debug.entitlements`, `App-Release.entitlements`
- Info.plist keys requiring justification (App Store): `NSLocationWhenInUseUsageDescription`, `NSCameraUsageDescription`, etc. — always provide meaningful strings
- `NSAppTransportSecurity`: never set `NSAllowsArbitraryLoads = true` in Release
- Background modes: declare only active ones; unused modes cause Review rejections

## Code Signing
- Use Xcode automatic signing for development
- CI/CD: use `fastlane match` with `readonly: true` for distribution
- Store certs in private Git repo or App Store Connect API; never in main repo
- Provisioning profiles: `match AppStore`, `match AdHoc` — regenerate quarterly
- Always verify `PRODUCT_BUNDLE_IDENTIFIER` matches App Store Connect record

## Provisioning Profiles
- `Development` — simulators + registered devices
- `AdHoc` — internal QA distribution (up to 100 devices)
- `AppStore` — production + TestFlight
- `Enterprise` — internal-only; never used for App Store submissions
- Rotate profiles before expiry; add new devices via `fastlane match add_device`

## Build & Release Checklist
- [ ] Increment build number on every CI build (`agvtool next-version -all`)
- [ ] Strip debug symbols: `STRIP_INSTALLED_PRODUCT = YES` in Release
- [ ] Enable bitcode only if required by target iOS version
- [ ] Run `swiftlint` and `swiftformat` before merge
- [ ] Archive with `xcodebuild -scheme App -configuration Release archive`

## Claude Kurallari
- `*.xcconfig` dosyalarini dogrudan duzenle — Xcode GUI ayarlarini asla degistirme
- Entitlement eklemeden once AppStore Review kılavuzunu kontrol et
- `match` ile imzalama; sertifika dosyalarini repo'ya commit etme
- Privacy key eksikse build reject olur — Info.plist'i her PR'da dogrula
