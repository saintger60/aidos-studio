---
id: mobile-hardening
title: Mobile App Hardening
triggers: [mobile security, app hardening, ssl pinning, jailbreak detection, root detection, obfuscation, mobile hardening]
domains: [mobile, security]
taskTypes: [security-review, feature]
weight: 6
---

# Mobile App Hardening (iOS + Android)

> Mobile cihaz guvensiz bir environment. App'i "client olarak trust etme" prensibi.

## Threat Model

- **Compromised device** — jailbroken/rooted, malware, debugger attached.
- **Network MITM** — rogue WiFi, corporate proxy with CA, BGP hijack.
- **Reverse engineering** — attacker decompile, binary patching.
- **Cloned app** — repackaged APK, modified client.
- **Session theft** — token ekrandan okunmus, keychain dump.

Prensip: **Server authoritative**. Client sadece display katmani; tum business rule server'da re-check edilmeli.

## Certificate Pinning

Neden: rogue CA (enterprise MDM, state actor, corporate proxy) trust store'a eklenirse TLS yeterli degil — MITM gorunmez hale gelir.

**Nasil**: app binary'sine sunucu public key hash'ini goml. TLS handshake'ten sonra alinan zinciri bu hash'le karsilastir. Match yoksa baglantiyi kes.

### iOS (Swift) — TrustKit

```swift
// WRONG — URLSession defaults (trust store'a guvenir)
let task = URLSession.shared.dataTask(with: url) { ... }

// RIGHT — TrustKit pinning
import TrustKit

let config: [String: Any] = [
  kTSKPinnedDomains: [
    "api.acme.com": [
      kTSKEnforcePinning: true,
      kTSKIncludeSubdomains: true,
      kTSKPublicKeyHashes: [
        "primary_pin_base64==",
        "backup_pin_base64=="   // rotation icin ASLA tekli pin!
      ]
    ]
  ]
]
TrustKit.initSharedInstance(withConfiguration: config)
```

### Android (Kotlin) — OkHttp CertificatePinner

```kotlin
// WRONG — default TrustManager
val client = OkHttpClient()

// RIGHT — pinned
val pinner = CertificatePinner.Builder()
    .add("api.acme.com", "sha256/primary_pin_base64=")
    .add("api.acme.com", "sha256/backup_pin_base64=")  // yedek pin
    .build()

val client = OkHttpClient.Builder()
    .certificatePinner(pinner)
    .build()
```

### Rotation Strategy

- **Backup pin zorunlu**. Tek pin ile cert rotasyonu sirasinda her kullanici app'i brick.
- **OTA pin update mechanism**. App launch'ta server'dan imzali pin manifesti cek.
- **Soft-fail periyodu** yeni pin deploy'unda; metric ile watch.

## Jailbreak / Root Detection

Ne yaparsa yapsin %100 bypass edilemez (Frida, Magisk Hide, Liberty). Ama **friction + telemetry** saglar.

### iOS

```swift
func isJailbroken() -> Bool {
    // 1. Cydia / Sileo dosyalari
    let paths = [
        "/Applications/Cydia.app",
        "/Library/MobileSubstrate/MobileSubstrate.dylib",
        "/bin/bash", "/usr/sbin/sshd", "/etc/apt"
    ]
    if paths.contains(where: { FileManager.default.fileExists(atPath: $0) }) {
        return true
    }
    // 2. URL scheme
    if let url = URL(string: "cydia://"), UIApplication.shared.canOpenURL(url) {
        return true
    }
    // 3. Sandbox escape testi — sandbox'ta /private yazilamaz
    do {
        try "x".write(toFile: "/private/jailbreak_test", atomically: true, encoding: .utf8)
        try FileManager.default.removeItem(atPath: "/private/jailbreak_test")
        return true
    } catch { return false }
}
```

### Android

- `/system/app/Superuser.apk`, `/system/xbin/su`, `/sbin/magisk` kontrol.
- `Build.TAGS.contains("test-keys")` — custom ROM signal.
- **Play Integrity API** (SafetyNet halefi) — Google-backed attestation.

```kotlin
IntegrityManagerFactory.create(context)
  .requestIntegrityToken(
    IntegrityTokenRequest.builder()
      .setNonce(serverNonce)          // server-issued, replay engelle
      .build()
  )
  .addOnSuccessListener { response ->
      // server'a token'i yolla, decode + verdict kontrol
      api.verifyIntegrity(response.token())
  }
```

### Eylem

Jailbreak tespit edildiginde: (a) warn + devam, (b) hassas feature'lari (payment, banking) kapa, (c) tamamen blokla. **Business karari** — banking hard block, genel app warn yeter.

## Device Attestation

Cihazin gercek bir Apple/Google cihazi oldugunu server'a kanitlar.

### iOS — App Attest

```swift
let service = DCAppAttestService.shared
service.generateKey { keyId, error in
    let challenge = serverChallenge // server'dan al
    let hash = SHA256.hash(data: challenge.data(using: .utf8)!)
    service.attestKey(keyId!, clientDataHash: Data(hash)) { attestation, error in
        // server'a yolla, Apple DeviceCheck'e dogrulatsin
    }
}
```

### Android — Play Integrity

Yukaridaki ornek. `integrityToken` server'da Google API'ye post edilir, `deviceIntegrity`, `appIntegrity`, `accountDetails` doner.

SafetyNet **2024'te EOL** — Play Integrity kullan.

## Biometric Authentication

**Asla** biometric'i stand-alone auth olarak kullanma. **Zorunlu**: server-side session token + device passcode fallback.

### iOS — LAContext

```swift
let context = LAContext()
var error: NSError?
if context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) {
    context.evaluatePolicy(.deviceOwnerAuthentication,  // fallback: passcode
                            localizedReason: "Sign in to Acme") { success, err in
        if success {
            // KEYCHAIN'den server token al, API call yap
        }
    }
}
```

### Android — BiometricPrompt

```kotlin
val prompt = BiometricPrompt(this, executor, object : BiometricPrompt.AuthenticationCallback() {
    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
        // Keystore key unlock oldu, artik imzali request atilabilir
    }
})
val info = BiometricPrompt.PromptInfo.Builder()
    .setTitle("Acme girisi")
    .setAllowedAuthenticators(BIOMETRIC_STRONG or DEVICE_CREDENTIAL)
    .build()
prompt.authenticate(info)
```

**BIOMETRIC_STRONG** (Class 3) zorunlu — Class 2 (face unlock bazi cihazlarda) kullanilmamali hassas islem icin.

## Secure Storage

### iOS

```swift
// WRONG — UserDefaults plain
UserDefaults.standard.set(token, forKey: "api_token")

// RIGHT — Keychain, access control, secure enclave
let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrAccount as String: "api_token",
    kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
    kSecValueData as String: token.data(using: .utf8)!
]
SecItemAdd(query as CFDictionary, nil)
```

### Android

```kotlin
// WRONG — SharedPreferences plain
getSharedPreferences("app", MODE_PRIVATE).edit().putString("token", token).apply()

// RIGHT — EncryptedSharedPreferences (Keystore-backed)
val masterKey = MasterKey.Builder(context)
    .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
    .build()

val prefs = EncryptedSharedPreferences.create(
    context, "secure_prefs", masterKey,
    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
)
prefs.edit().putString("token", token).apply()
```

React Native: `AsyncStorage` plain — kullanma. `react-native-keychain`, `expo-secure-store`.

## Code Obfuscation

**Not a security boundary** — friction sadece. Gercek secret asla binary'de olmamali.

- iOS: symbol stripping, Swift access modifier, `-Osize`. Limited.
- Android: **ProGuard / R8** zorunlu prod build. `isMinifyEnabled = true`.

```kotlin
android {
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}
```

## Deep Links / Universal Links

### iOS — Universal Links

`apple-app-site-association` (AASA) dosyasi `https://acme.com/.well-known/apple-app-site-association`:

```json
{
  "applinks": {
    "details": [{
      "appIDs": ["TEAM123.com.acme.app"],
      "components": [{ "/": "/order/*" }]
    }]
  }
}
```

### Android — App Links

`assetlinks.json` `https://acme.com/.well-known/assetlinks.json`:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.acme.app",
    "sha256_cert_fingerprints": ["AA:BB:CC:..."]
  }
}]
```

Domain dogrulamasi yapilmazsa custom scheme (`acme://`) **spoof edilir** — baska app ayni scheme'i register edip intercept edebilir. Her zaman universal/app links tercih et.

## Push Notifications

- iOS: **APNs**, token registration, refresh handling.
- Android: **FCM**, token refresh callback.

### Privacy

```swift
// WRONG — hassas veri body'de
let payload = ["alert": "Payment of $500 to John confirmed"]

// RIGHT — data-only push, app acilir detay cekilir
let payload = [
    "aps": ["content-available": 1],
    "type": "payment_confirmed",
    "id": "txn_123"   // sadece reference
]
```

Notification body ekranda lock screen'de gorunuyor, ss alinabiliyor. Sensitive field asla.

## App Store / Play Store Review Gotchas

- **Missing privacy policy URL** — zorunlu.
- **Inappropriate content labels** — age rating dogru olsun.
- **Private API usage** (iOS) — `NSLog`, `_privateMethod`, SPI — otomatik reject.
- **Background location abuse** — "Always" permission sebebini net acikla, aksi red.
- **IDFA / tracking** — App Tracking Transparency (iOS) prompt zorunlu.
- **Permission creep** — istenmeyen permission'lar red.
- **Dark patterns / misleading IAP** — Apple & Google strict.

## Wrong vs Right

```
WRONG:
- Plain HTTP API (prod'da), UserDefaults token
- No pinning, corporate proxy MITM gorulur
- Biometric-only auth, server session yok
- Custom URL scheme deep link, spoof mumkun
- Push body'de "kredi karti son 4 hane"
- No jailbreak detection, banking flow akiyor
```

```
RIGHT:
- HTTPS + certificate pinning + backup pin
- Keychain / EncryptedSharedPreferences
- Biometric + server session token + device passcode fallback
- Universal/App links with AASA/assetlinks dogrulanmis
- Data-only push, sensitive reference ile
- Play Integrity / App Attest ile device attestation
- Jailbreak detection + hassas feature block
- ProGuard/R8 release build, symbol stripping iOS
```

## Claude Kurallari

- **Asla** mobile app'te plain HTTP oner prod'da; HTTPS + **certificate pinning + backup pin** zorunlu.
- **Asla** hassas veriyi UserDefaults / SharedPreferences / AsyncStorage plain tut; Keychain / EncryptedSharedPreferences.
- **Asla** biometric auth'u stand-alone olarak tasarlama; **her zaman** server-side session token + device passcode fallback.
- **Her zaman** device attestation (App Attest iOS, Play Integrity Android) server-side verify et hassas flow'larda.
- **Her zaman** deep link icin universal/app links + AASA/assetlinks dogrulama; custom scheme **sadece** fallback.
- **Asla** push notification body'sinde hassas bilgi (PII, tutar, kart, OTP); data-only + in-app fetch.
- **Her zaman** Android release build'de ProGuard/R8 minify acik (`isMinifyEnabled = true`).
- Jailbreak/root detection'i **defense-in-depth** olarak ekle; tek basina guvenlik sayma.
- Pin rotation stratejisi (backup pin + OTA manifest) olmadan pinning ekleme — brick riski.
- SafetyNet **deprecated** — Play Integrity API oner.
