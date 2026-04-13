---
id: interaction-design
title: Interaction Design Protocol
triggers: [interaction design, microinteraction, animation, transition, gesture, feedback]
domains: [ux, design]
taskTypes: [design, feature]
weight: 6
---

# Interaction Design Protocol

## State Transitions

Her interaktif element 5 durumu desteklemeli:

```
1. Default     → Normal gorunum
2. Hover       → Mouse uzerinde (desktop)
3. Active      → Tiklanmis/dokunulmus
4. Disabled    → Kullanilamaz (gri, cursor: not-allowed)
5. Loading     → Islem devam ediyor (spinner veya skeleton)
```

### Buton States
```
Default   → bg-primary, text-white
Hover     → bg-primary-dark (darken 10%)
Active    → bg-primary-darker (darken 20%), scale(0.98)
Disabled  → bg-neutral-300, text-neutral-500, pointer-events: none
Loading   → bg-primary, spinner icon, text "Yukleniyor...", disabled
```

### Form Input States
```
Default   → border-neutral-300
Focus     → border-primary, ring-2 ring-primary/20
Error     → border-error, ring-2 ring-error/20, error mesaji altinda
Success   → border-success (validation gecti)
Disabled  → bg-neutral-100, cursor: not-allowed
```

## Micro-interactions

### Feedback Patterns
```
Action              Feedback                    Timing
─────               ─────                       ─────
Button click        Scale(0.98) + color shift   150ms
Form submit         Button -> loading state     Immediate
Save success        Toast notification (green)  300ms appear, 3s auto-hide
Delete              Confirm dialog              Immediate
Error               Inline error + shake        200ms
Drag item           Shadow + opacity change     During drag
Toggle              Smooth slide + color        200ms
Accordion open      Smooth height transition    300ms
Page transition     Fade in                     200ms
Skeleton -> content Fade in                     300ms
```

### Toast / Notification
```
Position: top-right (desktop), top-center (mobile)
Duration: 3s (info), 5s (error), persistent (action required)
Max visible: 3 (queue the rest)
Dismiss: click X or swipe
Type: success (green), error (red), warning (yellow), info (blue)
```

### Modal / Dialog
```
Open: fade in (200ms) + slide up (200ms)
Close: fade out (150ms)
Backdrop: bg-black/50, click to close (EXCEPT confirm dialogs)
Focus trap: Tab stays inside modal
Close: Escape key, X button, backdrop click
Size: sm (400px), md (560px), lg (720px), full (mobile)
```

## Empty States

```
Her liste/collection icin empty state ZORUNLU:

1. Icon/illustration (optional)
2. Title: "Henuz [item] yok"
3. Description: "Ilk [item]'inizi ekleyerek baslayIn"
4. CTA button: "[Item] Ekle"

ASLA bos beyaz ekran gosterme.
```

## Loading Patterns

```
Initial page load  → Full page skeleton
Data refresh       → Content skeleton (header preserved)
Button action      → Button loading state
Infinite scroll    → Row skeleton (3 rows)
Image              → Blur placeholder → sharp image
Navigation         → Progress bar (top)

YASAK:
- Blank screen while loading
- Full page spinner
- Blocking UI without feedback
```

## Confirmation Patterns

```
Low risk (undo mumkun): Toast ile "Geri al" linki
  Ornek: "Arsive tasindin" [Geri Al]

Medium risk: Inline confirm
  Ornek: "Silmek istediginizden emin misiniz?" [Iptal] [Sil]

High risk (geri alinamaz): Type-to-confirm dialog
  Ornek: "Hesabinizi silmek icin 'SIL' yazin" [____] [Hesabi Sil]
```

## Claude Kurallari
1. Yeni buton -> tum 5 state tanimla (default, hover, active, disabled, loading)
2. Yeni liste -> empty state ZORUNLU
3. Async islem -> loading state ZORUNLU
4. Destructive islem -> confirmation ZORUNLU (risk seviyesine gore)
5. Animasyon -> prefers-reduced-motion kontrolu ZORUNLU
6. Toast -> max 3s auto-hide, error icin daha uzun
