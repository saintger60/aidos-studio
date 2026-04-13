---
id: push-notifications-protocol
title: Push Notifications Protocol
triggers: [push notification, fcm, apns, firebase messaging, push, mobile push]
domains: [mobile]
taskTypes: [feature]
weight: 6
---

# Push Notifications Protocol

## APNs Setup (iOS)
- Use token-based auth (`.p8` key) — not certificate-based; keys don't expire
- Store `.p8` key in vault; never commit to repo
- Required: Team ID, Key ID, Bundle ID for JWT construction
- Entitlement: `aps-environment = production` in Release, `development` in Debug
- Request permission at a contextually relevant moment — not on cold launch

## FCM Setup (Android)
- Add `google-services.json` to `app/` module (gitignored in public repos)
- Use Firebase SDK v32+ for HTTP v1 API (legacy API deprecated June 2024)
- Target Android 13+: declare `POST_NOTIFICATIONS` permission and request at runtime

## Token Management
- Register token on every app launch; tokens rotate — never cache indefinitely
- Store token server-side keyed by `user_id + device_id`
- Handle token refresh: `onTokenRefresh` (Android), `didRegisterForRemoteNotificationsWithDeviceToken` (iOS)
- Delete token from server on logout
- Retry failed deliveries with exponential backoff (max 3 attempts)

## Payload Design
```json
{
  "aps": { "alert": { "title": "...", "body": "..." }, "sound": "default", "badge": 1 },
  "data": { "type": "order_update", "id": "abc123", "deep_link": "/orders/abc123" }
}
```
- Keep payload under 4KB (APNs) / 4KB (FCM)
- `data` key carries structured payload; never put PII in notification body
- Use `content-available: 1` for silent push (background refresh)
- `mutable-content: 1` enables Notification Service Extension for rich media

## Rich Notifications
- iOS: `UNNotificationServiceExtension` to attach images/video before display
- Android: `BigPictureStyle` or `MessagingStyle` via NotificationCompat
- Image URLs: CDN-hosted, HTTPS, <1MB for reliable download in extension timeout

## Silent Push
- iOS: requires `background fetch` capability + `content-available: 1`
- Budget: OS throttles — do not rely on silent push for real-time data
- Use for cache warming, config updates, lightweight sync only

## Permissions Prompt Strategy
- Delay prompt until user has experienced core value (typically after first meaningful action)
- Show pre-permission modal explaining benefit before OS dialog
- If denied: surface in-app banner linking to Settings
- Track opt-in rate; A/B test prompt timing

## Claude Kurallari
- `.p8` ve `google-services.json` dosyalarini repoya ekleme
- Token'i her login'de sunucuya yeniden kaydet
- Silent push'u yuksek frekansta kullanma — OS throttle eder
- Bildirim metni icinde PII (email, telefon) gonderme
