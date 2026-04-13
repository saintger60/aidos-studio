---
id: e2e-testing-protocol
title: E2E Testing Protocol
triggers: [e2e, end to end, playwright, cypress, selenium, webdriver, browser test]
domains: [testing, frontend]
taskTypes: [test]
weight: 7
---

# E2E Testing Protocol

## Framework Seçimi

- **Playwright**: tercih edilen — multi-browser, network intercept, trace viewer
- **Cypress**: React/Vue projelerde alternatif
- Her ikisi de CI'da headed değil headless çalıştır

## Page Object Model (POM)

```typescript
// pages/LoginPage.ts
export class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/login');
  }

  async login(email: string, password: string) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
    await this.page.waitForURL('/dashboard');
  }

  async expectError(message: string) {
    await expect(this.page.getByRole('alert')).toContainText(message);
  }
}

// tests/login.spec.ts
test('should redirect to dashboard after successful login', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('user@example.com', 'Password123!');
  await expect(page).toHaveURL('/dashboard');
});
```

## Test Data Management

```typescript
// Global setup — seed test verisini bir kez oluştur
// playwright.config.ts globalSetup: './tests/global-setup.ts'

export default async function globalSetup() {
  const response = await request.newContext();
  await response.post('/api/test/seed', {
    data: { scenario: 'e2e-baseline' },
    headers: { 'x-test-secret': process.env.TEST_SECRET },
  });
}
```

- Test verisi production verisinden ayrı — test environment'a özgü
- PII içeren veri kullanma — syntetik veri üret
- Her test kendi verisini oluştur veya global fixture kullan

## Authentication Fixture

```typescript
// tests/fixtures/auth.ts — login işlemini tek seferlik yap, storage state kaydet
import { test as base } from '@playwright/test';

export const test = base.extend<{ authenticatedPage: Page }>({
  authenticatedPage: async ({ page }, use) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(process.env.TEST_USER_EMAIL!);
    await page.getByLabel('Password').fill(process.env.TEST_USER_PASSWORD!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL('/dashboard');
    await use(page);
  },
});
```

```bash
# Storage state ile session reuse — her test için tekrar login etme
npx playwright auth  # bir kez çalıştır, auth.json oluştur
```

## CI Gate

```yaml
# playwright.config.ts
export default {
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 2 : 0,  # CI'da flaky için 2 retry
  reporter: [['html', { open: 'never' }], ['junit', { outputFile: 'results.xml' }]],
};
```

```yaml
# GitHub Actions
- name: E2E Tests
  run: npx playwright test
- name: Upload Playwright Report
  uses: actions/upload-artifact@v4
  if: always()
  with:
    name: playwright-report
    path: playwright-report/
```

## Flaky Test Politikası

- Flaky test = CI'da 3 kez ardışık farklı sonuç — hemen quarantine
- Quarantine: `test.skip` + Jira ticket + 7 gün içinde düzelt
- Root cause: timing, race condition, test data isolation
- `waitForSelector` yerine `getByRole/getByLabel` kullan — daha stabil

```typescript
// Kotu — timing issue
await page.waitForTimeout(2000);

// Iyi — condition-based wait
await page.waitForResponse(resp => resp.url().includes('/api/users') && resp.status() === 200);
await expect(page.getByTestId('user-list')).toBeVisible();
```

## Selector Öncelik Sırası

1. `getByRole` — accessibility
2. `getByLabel` — form elements
3. `getByText` — text content
4. `getByTestId` — `data-testid` attribute (CSS/ID değil)
5. CSS selector — son çare

---

## Claude Kurallari

1. E2E test'te doğrudan DB sorgusu yapma — UI veya API aracılığıyla kontrol et.
2. `waitForTimeout` kullanma — semantic wait'ler tercih et.
3. Her test POM kullanmalı — raw `page.click('.btn')` yasak.
4. Flaky test 7 gün boyunca açık kalırsa CI'dan çıkar — teknik debt ticket aç.
5. E2E test production DB'ye dokunmamalı — dedicated test environment zorunlu.
6. `data-testid` attribute'ları production build'e de ekle — test için kaldırma.
7. Paralel test için global state'den kaçın — her worker bağımsız çalışmalı.
