---
id: load-testing-protocol
title: Load Testing Protocol
triggers: [load test, k6, jmeter, locust, stress test, performance test, load testing]
domains: [testing, performance]
taskTypes: [performance-tuning, test]
weight: 7
---

# Load Testing Protocol

## Araç Seçimi

- **k6**: JavaScript tabanlı, CI entegrasyonu kolay — tercih
- **Gatling**: Scala/Java, enterprise, detaylı raporlama
- **Artillery**: YAML konfigürasyonlu, hızlı başlangıç
- **Locust**: Python, programatik senaryolar

## Test Türleri

### 1. Baseline Test
Normal yük altında temel metrikleri ölç:
```javascript
// k6 baseline
export const options = {
  vus: 10,          // 10 sanal kullanıcı
  duration: '5m',   // 5 dakika
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95. yüzdelik < 500ms
    http_req_failed: ['rate<0.01'],    // hata oranı < %1
  },
};
```

### 2. Load Test
Beklenen peak yük:
```javascript
export const options = {
  stages: [
    { duration: '2m', target: 100 },   // ramp up
    { duration: '10m', target: 100 },  // sustain
    { duration: '2m', target: 0 },     // ramp down
  ],
};
```

### 3. Stress Test
Kırılma noktasını bul:
```javascript
export const options = {
  stages: [
    { duration: '5m', target: 100 },
    { duration: '5m', target: 300 },
    { duration: '5m', target: 600 },
    { duration: '5m', target: 1000 },
    { duration: '5m', target: 0 },
  ],
};
```

### 4. Soak Test
Uzun süreli bellek/resource leak tespiti:
```javascript
export const options = {
  vus: 50,
  duration: '4h',  // 4 saat — memory leak, connection pool exhaustion
};
```

### 5. Spike Test
Ani yük artışı:
```javascript
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '10s', target: 500 },  // ani spike
    { duration: '30s', target: 10 },
  ],
};
```

## k6 Script Şablonu

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('errors');

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/api/products`, {
    headers: { Authorization: `Bearer ${__ENV.TEST_TOKEN}` },
  });

  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
    'body has products': (r) => JSON.parse(r.body).length > 0,
  });

  errorRate.add(!success);
  sleep(1);
}
```

## Performance Thresholds (SLA)

| Endpoint Tipi | p50 | p95 | p99 | Hata Oranı |
|---------------|-----|-----|-----|------------|
| Static/cached | <50ms | <100ms | <200ms | <0.1% |
| Read API | <100ms | <300ms | <500ms | <0.5% |
| Write API | <200ms | <500ms | <1000ms | <1% |
| Report/batch | <1s | <3s | <5s | <2% |

## CI Entegrasyonu

```yaml
# GitHub Actions — staging'e deploy sonrası
load-test:
  needs: deploy-staging
  runs-on: ubuntu-latest
  steps:
    - uses: grafana/k6-action@v0.3.1
      with:
        filename: tests/load/baseline.js
      env:
        BASE_URL: ${{ vars.STAGING_URL }}
        TEST_TOKEN: ${{ secrets.LOAD_TEST_TOKEN }}
    - name: Upload results
      uses: actions/upload-artifact@v4
      with:
        name: k6-results
        path: k6-results.json
```

## Performance Regression Tespiti

```javascript
// Önceki baseline ile karşılaştır
export const options = {
  thresholds: {
    // Bir önceki baseline'dan %20'den fazla yavaşlama = fail
    http_req_duration: ['p(95)<600'],  // önceki: 500ms + %20 buffer
  },
};
```

- Trend tracking: k6 Cloud, Grafana, InfluxDB
- Alert: p95 %20 artarsa Slack/PagerDuty notification

---

## Claude Kurallari

1. Load test asla production'a karşı çalıştırma — staging veya isolated env.
2. Spike test öncesi DBA ve DevOps'u bilgilendir — DB connection exhaustion riski.
3. Test token'ları ayrı hesap — production kullanıcı verisini kirletme.
4. Threshold'ları geçemeyen load test: PR'ı block et veya postmortem yaz.
5. Soak test sonuçlarını kaydet — memory trend grafiği zorunlu.
6. `sleep(1)` zorunlu — sleep olmadan test unrealistic yük oluşturur.
7. Load test scriptlerini kaynak kodla birlikte version control'de tut.
