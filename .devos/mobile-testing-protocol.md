---
id: mobile-testing-protocol
title: Mobile Testing Protocol
triggers: [mobile testing, appium, detox, espresso, xctest, device farm, mobile test]
domains: [mobile, testing]
taskTypes: [test]
weight: 5
---

# Mobile Testing Protocol

## Test Pyramid
- Unit (70%): ViewModels, Repositories, Mappers, pure logic
- Integration (20%): DB + Network + ViewModel together
- E2E (10%): critical user journeys only

## XCTest (iOS)
- Unit tests: `XCTestCase` + async/await; use `@MainActor` for ViewModel tests
- UI tests: `XCUIApplication` — keep selectors stable with `accessibilityIdentifier`
- Async: `XCTestExpectation` or `await fulfillment(of:)`
- Mocking: use protocols for dependencies; inject via init
- Run tests on CI with: `xcodebuild test -scheme App -destination 'platform=iOS Simulator,name=iPhone 16'`

## Espresso (Android)
- `@HiltAndroidTest` for DI-integrated tests
- Use `IdlingResource` for async operations — never `Thread.sleep`
- Prefer `onView(withId(R.id.foo))` over text matchers for stability
- `ActivityScenario.launch<MainActivity>()` pattern for each test
- Compose UI tests: `composeTestRule.onNodeWithTag("tag").assertIsDisplayed()`

## Detox (React Native / Cross-platform E2E)
- Config in `.detoxrc.js`; separate configs per platform
- Use `device.reloadReactNative()` between tests for isolation
- Avoid `waitFor().toBeVisible().withTimeout()` — fragile; prefer mock network
- Run on CI: `detox test --configuration ios.sim.release`

## Snapshot Testing
- iOS: `swift-snapshot-testing` (Point-Free) — `assertSnapshot(of: view, as: .image)`
- Android: Paparazzi library — no device/emulator needed, fast CI
- Store snapshots in repo; review diffs in PR
- Re-record: `record: true` flag; commit new snapshots separately

## Device Farm
- **BrowserStack App Automate**: real devices, Appium-compatible
- **Firebase Test Lab**: Android + iOS, integrates with GCP CI
- Minimum device matrix: latest OS, latest-1 OS, mid-range device (e.g., Pixel 6a)
- Run smoke suite on device farm per release candidate

## CI Integration
```yaml
# Example GitHub Actions step
- name: Run iOS Tests
  run: xcodebuild test -scheme App -destination 'platform=iOS Simulator,name=iPhone 16' | xcpretty
```
- Gate merges on unit + integration tests
- E2E + device farm: run nightly or on release branch only

## Coverage
- iOS: Xcode code coverage; export with `xccov`; gate at 70%
- Android: JaCoCo; gate at 70% line coverage
- Coverage for ViewModels mandatory; Views optional

## Claude Kurallari
- Test'lerde `Thread.sleep` / `DispatchQueue.asyncAfter` kullanma — IdlingResource/expectation kullan
- Snapshot degisikliklerini logic degisiklikleriyle ayni commit'e koyma
- Flaky test'i disable etme — fix et veya issue ac
- Device farm'i her commit'te calistirma; release branch'te calistir
