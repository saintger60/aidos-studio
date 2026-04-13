---
id: visual-regression-protocol
title: Visual Regression Testing
triggers: [visual regression, chromatic, percy, screenshot test, visual test, playwright visual]
domains: [testing, frontend]
taskTypes: [test, feature]
weight: 6
---

# Visual Regression Testing Protocol

## Araç Seçimi

- **Chromatic**: Storybook entegrasyonu için tercih
- **Percy**: Playwright/Cypress entegrasyonu için
- **Playwright screenshot**: self-hosted, CI maliyeti düşük alternatif
- Karar: Storybook kullanıyorsan Chromatic, E2E tabanlıysa Percy

## Snapshot Baseline Oluşturma

```bash
# Chromatic — ilk baseline
npx chromatic --project-token=<token> --auto-accept-changes

# Percy
percy exec -- playwright test --grep @visual

# Playwright built-in
npx playwright test --update-snapshots  # ilk kez veya kasıtlı değişiklik
```

- Baseline'ı sadece bilerek değiştir — PR review'da görsel onay zorunlu
- Baseline dosyaları git'e commit et (Playwright) veya cloud'da sakla (Chromatic/Percy)

## Chromatic Entegrasyonu

```yaml
# GitHub Actions
- name: Publish to Chromatic
  uses: chromaui/action@v11
  with:
    projectToken: ${{ secrets.CHROMATIC_PROJECT_TOKEN }}
    exitZeroOnChanges: false  # değişiklik varsa fail et
    autoAcceptChanges: 'main'  # main branch'te otomatik kabul
```

```typescript
// .storybook/main.ts — snapshot için tüm stories dahil
export default {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@chromatic-com/storybook'],
};
```

## Percy Entegrasyonu

```typescript
// Playwright ile Percy
import { percySnapshot } from '@percy/playwright';

test('dashboard visual', async ({ page }) => {
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  await percySnapshot(page, 'Dashboard - Default State');
  
  // Hover state
  await page.hover('[data-testid="user-menu"]');
  await percySnapshot(page, 'Dashboard - User Menu Open');
});
```

## Playwright Screenshot (Self-Hosted)

```typescript
// tests/visual/dashboard.spec.ts
test('dashboard matches snapshot', async ({ page }) => {
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  // Animasyonları durdur
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; }' });
  await expect(page).toHaveScreenshot('dashboard.png', {
    threshold: 0.1,      // %10 piksel farkına izin ver
    maxDiffPixels: 100,  // maksimum farklı piksel sayısı
  });
});
```

## Tolerans Thresholds

| Eleman | threshold | maxDiffPixels |
|--------|-----------|---------------|
| Statik sayfa | 0.05 | 50 |
| Dinamik içerik (tarih, sayı) | 0.15 | 200 |
| Animasyonlu bileşen | 0.20 | 300 |
| Full-page screenshot | 0.10 | 500 |

## Review Workflow

1. PR açıldığında CI visual test çalışır
2. Fark varsa: Chromatic/Percy review URL'si PR comment'e eklenir
3. Tasarımcı veya tech lead approve/reject eder
4. Approve → baseline güncellenir, merge blokajı kalkar
5. Reject → geliştirici düzeltme yapar

## Kaçınılacak Durumlar

```typescript
// Dinamik içeriği snapshot öncesi dondur
await page.evaluate(() => {
  // Tarih/saat gösterimi
  document.querySelectorAll('[data-dynamic]').forEach(el => {
    el.textContent = 'STATIC_VALUE';
  });
});

// Loading state'inde snapshot alma
await page.waitForSelector('[data-loading]', { state: 'detached' });

// Font loading bekle
await page.waitForLoadState('networkidle');
```

---

## Claude Kurallari

1. Visual test öncesi animasyonları CSS injection ile durdur.
2. Dinamik içerik (tarih, kullanıcı adı) snapshot'ta maskelenmeli.
3. Baseline değişikliği code review + tasarımcı onayı olmadan merge edilemez.
4. `--update-snapshots` komutunu CI'da çalıştırma — sadece local geliştirmede.
5. Screenshot boyutu: full-page değil visible viewport — daha az flaky.
6. Visual test suite yavaş — unit/integration'dan ayrı CI job'da çalıştır.
7. Font render farkı için platform-specific baseline kullan (linux-only CI).
