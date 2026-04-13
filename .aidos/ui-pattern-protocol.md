---
id: ui-pattern-protocol
title: UI Architecture Pattern Protocol
triggers: [ui pattern, ui architecture, layout pattern, interface pattern, app shell]
domains: [frontend, design]
taskTypes: [design, discovery]
weight: 5
---

# UI Architecture Pattern Protocol

> `architecture-planner.md` **high-level** mimari pattern'ler icerir
> (layered, hexagonal, clean, microservice).
>
> Bu dokuman **UI katmani** pattern'lerini icerir: MVC, MVP, MVVM, VIPER,
> MVI, Flux, Redux, TCA, Clean Swift. Her platform icin ayri.

## Nasil Calisir (Discovery'de)

Claude platform sectikten sonra (nextjs/flutter/swiftui/kotlin-compose),
**otomatik olarak** o platform icin en uygun UI pattern'i onerir.
Kullanici farkli istiyorsa override edebilir.

## Platform × Pattern Matrisi

### Web — React (Next.js / Remix)

| Pattern | Ne Zaman | Kim Kullaniyor |
|---------|----------|----------------|
| **Flux** (React default) | Cogu proje | Meta (original) |
| **Redux Toolkit** | Komplex global state | Large SPA'lar |
| **Zustand** | Orta olcek, hizli | Modern startup |
| **Jotai** | Atomic state | React 18+ projeleri |
| **Server Component pattern** | Next.js 14+ | Modern SSR (tavsiye) |
| **Context + useReducer** | Small app | Minimal tooling |

**Tavsiye:** Next.js 14+ ile **Server Components + Zustand** (client state)

### Web — Vue (Nuxt)

| Pattern | Ne Zaman |
|---------|----------|
| **Pinia** | Default, tavsiye |
| **Composition API** | Component logic |
| **Vuex** | Legacy, kullanma |

**Tavsiye:** Nuxt 3 + Pinia

### iOS — SwiftUI

| Pattern | Ne Zaman | Aciklama |
|---------|----------|----------|
| **MVVM** | Orta/buyuk app | SwiftUI native, ObservableObject |
| **TCA** (The Composable Architecture) | Large app, test edilebilirlik | Point-Free, function-based |
| **Clean Swift (VIP)** | Enterprise | Screen = Interactor + Presenter + Router |
| **Redux (Swift)** | Global state | Redux pattern Swift'te |
| **MV** (Model-View) | Small app | SwiftUI minimal, no ViewModel |

**Tavsiye:**
- Small/MVP: **MV** (SwiftUI'nin kendi tavsiyesi)
- Medium: **MVVM** (ObservableObject + @Published)
- Large/team: **TCA** (test edilebilirlik + determinism)

### Android — Jetpack Compose

| Pattern | Ne Zaman | Aciklama |
|---------|----------|----------|
| **MVVM** | Default Google tavsiye | ViewModel + StateFlow |
| **MVI** | Unidirectional data flow | Redux-like |
| **Clean Architecture** | Enterprise | Domain + Data + Presentation layers |
| **Hilt DI** | DI gerekli | Dagger modern versiyon |

**Tavsiye:** MVVM + StateFlow + Hilt + Clean Architecture (Google recommended)

### Mobile — Flutter

| Pattern | Ne Zaman | Paket |
|---------|----------|-------|
| **Riverpod** | Modern default | flutter_riverpod |
| **Bloc** | Large app, event-driven | flutter_bloc |
| **Provider** | Simple state | provider |
| **GetX** | All-in-one (tartismali) | get |
| **MobX** | Reactive | mobx |

**Tavsiye:** Riverpod (modern, Provider'in successor'u)

### Mobile — React Native

| Pattern | Ne Zaman |
|---------|----------|
| **Zustand** | Simple |
| **Redux Toolkit** | Complex |
| **MobX** | Reactive |
| **Recoil** | Atomic (Meta) |

**Tavsiye:** Zustand (small) veya Redux Toolkit (large)

### Desktop — Tauri / Electron

Ayni web pattern'leri (React/Vue). Backend icin:
- **IPC Command Pattern** (Tauri commands, Electron IPC)

## Pattern Detaylari

### MVVM (Model-View-ViewModel)

```
Model       →  Data + business logic
ViewModel   →  Presentation logic, UI state, data transformation
View        →  UI, binds to ViewModel
```

**Klasörleme:**
```
lib/
  models/        — Pure data
  viewmodels/    — Presentation logic
  views/         — UI
  services/      — API, DB
```

**Ne zaman:** SwiftUI, Jetpack Compose, WPF, Vue.

### VIPER (iOS-ozel)

```
View          →  UI
Interactor    →  Business logic
Presenter     →  View logic, formats data
Entity        →  Model
Router        →  Navigation
```

**Klasörleme (iOS):**
```
Screens/
  Login/
    LoginViewController.swift   — View
    LoginInteractor.swift       — Business logic
    LoginPresenter.swift        — Presentation
    LoginRouter.swift           — Navigation
    LoginEntity.swift           — Model
```

**Ne zaman:** Large iOS enterprise. Overhead var ama test edilebilirlik yuksek.

### MVI (Model-View-Intent)

```
Intent    →  User action (button click, input)
Model     →  Single state object
View      →  Renders model, emits intent
```

**Ozellikler:**
- Unidirectional data flow
- Immutable state
- Redux benzeri

**Ne zaman:** Android Compose, complex state management, Redux sevmiyorsan.

### TCA (The Composable Architecture)

```swift
Reducer — Pure function (State, Action) → (State, Effect)
Store   — Holds state, dispatches actions
View    — Observes store, dispatches actions
```

**Ozellikler:**
- Function-based, pure
- Test edilebilirlik olaganustu
- Effect management (async)
- Composition (parent/child reducers)

**Ne zaman:** SwiftUI enterprise, test disiplini yuksek ekipler.

### Redux Toolkit

```
Slice → State + Reducers + Actions (tek dosya)
Store → Global state container
Hook  → useSelector + useDispatch
```

**Ozellikler:**
- Immutable (Immer ile)
- Time travel debugging
- Middleware (async, logger, persist)

**Ne zaman:** Large React SPA, global state agir.

### Clean Architecture (Android Google Way)

```
Presentation  →  Compose + ViewModel
Domain        →  UseCase + Entity + Repository interface
Data          →  Repository impl + API + DB
```

**Dependency rule:** Presentation → Domain ← Data
(Domain hicbir seyi bilmez, digerleri domain'i bilir)

**Ne zaman:** Android enterprise, long-term maintenance.

## Claude'un Akisi (Discovery'de)

```
Adim 1: Platform belirlendi (ornek: iOS, swiftui)
  ↓
Adim 2: Uygulamanin olcegi sor:
  "Uygulamanin olcegi ne olacak?
   - Small (1-5 ekran, simple)
   - Medium (5-20 ekran, orta)
   - Large (20+ ekran, team work)
   - Enterprise (100+ ekran, multi-module)"
  ↓
Adim 3: Pattern oner (yukaridaki tablolara gore):
  "iOS + Small → MV
   iOS + Medium → MVVM
   iOS + Large → MVVM veya TCA
   iOS + Enterprise → TCA veya Clean Swift"
  ↓
Adim 4: Kullanici onayla veya farkli sec
  ↓
Adim 5: Plan.json'a yaz:
  "uiPattern": "MVVM",
  "uiPatternReason": "iOS medium scale, native SwiftUI tavsiye"
  ↓
Adim 6: Scaffold bu pattern'e gore klasor yapisi olustur
```

## plan.json Entegrasyonu

```json
{
  "architecture": {
    "pattern": "clean",           // High-level (Clean Architecture)
    "uiPattern": "MVVM",           // UI-level pattern
    "uiPatternReason": "SwiftUI default, ObservableObject + @Published",
    "stateManagement": "ObservableObject",
    "navigation": "NavigationStack"
  }
}
```

## Decision Tree (Karar Agaci)

```
Platform: Web (React)
├── Server-heavy? → Next.js Server Components
├── Global state heavy? → Redux Toolkit
└── Default → Zustand + React Query

Platform: iOS (SwiftUI)
├── Small app? → MV (no ViewModel)
├── Medium? → MVVM
├── Large + test disiplini? → TCA
└── Legacy + UIKit karisik? → Clean Swift (VIP)

Platform: Android (Compose)
└── MVVM + StateFlow + Hilt (Google recommended, always)

Platform: Flutter
├── Small? → Riverpod simple providers
├── Medium? → Riverpod + AsyncNotifier
├── Event-driven? → Bloc
└── Multi-module? → Clean Architecture + Riverpod

Platform: React Native
├── Small? → Zustand
├── Large? → Redux Toolkit
└── Reactive? → MobX
```

## Anti-Pattern Kaciniklari

```
YASAK:
  - "Feature ekledikce ViewModel'i Controller'a doldurmak"
    → Fat ViewModel = Fat Controller (Massive ViewController sorunu)
  
  - "Her UI component'ine state yaymak"
    → State scattered = debugging imkansiz
  
  - "Business logic View'da"
    → Model.calculate() View'da olamaz, ViewModel/UseCase'de olmali
  
  - "3 state management library ayni projede"
    → Redux + Context + Zustand = kaos
  
  - "VIPER small app'te"
    → Gereksiz overhead, ekibi yavaslatir
  
  - "MVC (Massive View Controller)"
    → Apple bunu 2014'te terk etti, MVVM'e gec
```

## Claude Kurallari

1. Platform sectikten sonra **UI pattern** mutlaka onerilsin
2. Kullaniciya **neden bu pattern** acikla (olcek, framework, ekip)
3. plan.json'a `uiPattern` + `uiPatternReason` yaz
4. Scaffold pattern'e gore klasor yapisi olustur
5. Anti-pattern (massive VC, fat ViewModel) YASAK
6. Small app'te enterprise pattern (VIPER, Clean Swift) **onermz**
7. Framework'un tavsiye ettigi pattern'i default al
   (Google: MVVM, Apple: MV/MVVM, React: Zustand+RSC)
