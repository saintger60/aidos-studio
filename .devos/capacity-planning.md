---
id: capacity-planning
title: Capacity Planning + Load Shedding
triggers: [capacity planning, traffic forecast, load shedding, scaling, capacity, headroom, forecasting]
domains: [performance, infrastructure]
taskTypes: [performance-tuning, discovery]
weight: 6
---

# Capacity Planning + Traffic Forecasting + Load Shedding

## Why Capacity Planning

"Auto-scaling will handle it" is not a plan — it's a wish. Real capacity
planning prevents:
- Black Friday meltdowns
- Launch day outages
- Viral traffic spikes killing the database
- Paying for 10x headroom you never use

## Traffic Forecasting

Look at: historical patterns (daily, weekly, seasonal), growth trend (MoM, YoY),
campaign impact (marketing spikes, press, viral). Tools: Prophet (Meta, seasonal),
ARIMA (classical), LSTM/XGBoost (ML).

```python
# Prophet — gunluk rps forecast, ust sinir kullanilir
from prophet import Prophet
m = Prophet(yearly_seasonality=True, weekly_seasonality=True)
m.fit(df[['ds', 'y']])
forecast = m.predict(m.make_future_dataframe(periods=90))
peak_rps = forecast['yhat_upper'].max()  # guvenli tahmin
```

## Peak Load Formula

```
peak = baseline_rps * growth * campaign * safety
# ornek: 1000 * 1.5 (YoY) * 3.0 (launch) * 1.3 (safety) = 5850 rps
```

Always use **P99**, not average. Averages hide the spikes that kill you.

## Load Testing

| Test | Goal | Tool |
|------|------|------|
| Stress | Find breaking point | k6, Gatling |
| Soak | Find memory leaks | k6, JMeter |
| Spike | Sudden 10x surge | Artillery |
| Volume | Large data set | Locust |

```js
// k6 stress test — 500 VU ramp
import http from 'k6/http'
export const options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 500 },  // kirilma noktasi
    { duration: '2m', target: 0 },
  ],
  thresholds: { http_req_duration: ['p(99)<500'] },
}
export default () => { http.get('https://api.example.com/health') }
```

## Capacity Budget

- Headroom — target utilization 60-70% at peak
- Auto-scale — CPU > 70% for 2min triggers scale-out
- Cold start — measure boot + health check time
- Warm pool — N idle instances ready for fast scale-up

## Load Shedding — When You Can't Scale Fast Enough

When incoming traffic exceeds capacity, start dropping requests **by priority**.

Priority order (drop bottom-up):
1. Health checks (never drop — you'll false-positive)
2. Paid user requests
3. Free user requests
4. Anonymous requests
5. Bot / crawler traffic
6. Background jobs

```python
# Basit priority-based load shedder
def should_shed(req, current_load_pct):
    if current_load_pct < 80:
        return False  # her sey normal
    if req.is_healthcheck:
        return False  # asla
    if current_load_pct > 95:
        return req.tier != 'paid'  # sadece odeyenler gecsin
    if current_load_pct > 90:
        return req.tier == 'anon' or req.is_bot
    if current_load_pct > 80:
        return req.is_bot
    return False
```

**Return 503 FAST** — don't queue. Fast failure lets the client retry or degrade.

```http
HTTP/1.1 503 Service Unavailable
Retry-After: 30
Content-Type: application/json
{"error": "overloaded", "retry_after": 30}
```

## Graceful Degradation

When resources are tight, disable non-critical features:
- Turn off recommendations (static popular list instead)
- Disable search autocomplete (form submit instead)
- Serve cached version of homepage (even if 5min stale)
- Hide social feed, show "feed paused" message
- Feature flags for emergency shutoff

## Backpressure + Auto-Scaling

- Queue depth limits, circuit breaker, outbound semaphore
- Scale UP conservatively (cooldown), scale DOWN aggressively
- Kubernetes HPA (CPU/memory/custom), KEDA (queue depth, Kafka lag, cron)
- Per-plan rate limits (free: 100/min, pro: 10k/min), burst via token bucket

```yaml
# KEDA — queue depth'ine gore scale
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
spec:
  scaleTargetRef: { name: worker }
  minReplicaCount: 2
  maxReplicaCount: 50
  triggers:
    - type: rabbitmq
      metadata: { queueName: jobs, queueLength: "30" }
```

## Game Days for Capacity

Schedule quarterly exercises:
1. Simulate 10x peak traffic against staging
2. Measure time-to-scale
3. Verify load shedding drops the right requests
4. Verify graceful degradation flags still work
5. Record findings, fix gaps before real event

## Wrong: "Auto-scaling handles it"

```yaml
# KOTU — hic test edilmemis, headroom yok, shed plan yok
replicas: 2
hpa:
  minReplicas: 2
  maxReplicas: 100
  targetCPU: 80
# Black Friday'de cold start 5 dakika, DB baglantisi tukeniyor, herkes 503
```

## Right: Forecast + Load Test + Shed Plan + Game Day

```yaml
# IYI — capacity plan, headroom, warm pool, shed priority
replicas: 10        # forecast'a gore baseline
warmPool: 5         # hizli scale-up icin hazir
hpa:
  minReplicas: 10
  maxReplicas: 80
  targetCPU: 65     # %65 hedef, %35 headroom
loadShedding:
  enabled: true
  priority: [healthcheck, paid, free, anon, bot]
```

## Claude Kurallari

- Peak load icin formul kullan: baseline * growth * campaign * safety
- Auto-scale'e tek basina guvenme — load test + shed plan + game day yap
- Utilization hedefi %60-70, %35 headroom birak
- P99 latency'ye gore plan yap, ortalama yalan soyler
- Load shedding priority'si belirle: healthcheck > paid > free > anon > bot
- 503 Retry-After header'i ile hizli donus yap, istegi kuyrukta bekletme
- Graceful degradation icin feature flag'ler hazir olsun (recs, search, feed)
- KEDA ile queue-depth bazli scale kur, cron job'lar icin scheduled scale
- Quarterly game day yap — 10x traffic simule et ve shed order'i dogrula
- Cold start suresini olc — warm pool ile kapat
