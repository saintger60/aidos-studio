---
id: ab-testing-rigor
title: A/B Testing Statistical Rigor
triggers: [a/b test, ab testing, experiment, cuped, sequential testing, p-value, statistical significance, peeking, sample size]
domains: [experiments, data]
taskTypes: [feature, audit]
weight: 6
---

# A/B Testing Statistical Rigor (Sequential, CUPED, Peeking)

## Klasik A/B Test

Hipotez:
- **H0** (null): A ve B arasında fark yok
- **H1** (alternative): Fark var

Adımlar:
1. **Sample size** hesapla (MDE, α, power, variance)
2. Traffic split (%50/%50 genelde)
3. Koş, **sonuna kadar** bekle
4. **p < 0.05** ve direction doğruysa → ship

```python
# Sample size hesabı (proportion test)
from statsmodels.stats.power import NormalIndPower

analysis = NormalIndPower()
# MDE = 2% relative lift on 10% baseline → 10% → 10.2%
effect_size = 0.02 / ((0.10 * 0.90) ** 0.5)  # Cohen's h benzeri
n_per_arm = analysis.solve_power(effect_size=effect_size,
                                  alpha=0.05, power=0.80)
print(f"Arm başına {n_per_arm:.0f} kullanıcı")
```

## Peeking Problemi

Test sonuca **bakmak** istatistiksel özellikleri bozar.
Her bakışta Type I error oranı kümülatif olarak büyür.

```
Bir bakış   → false positive %5
Her gün bak → false positive %30+ (10 günde)
"Kazanıyoruz, durduralım" → çoğunlukla yanılgı
```

```python
# WRONG — günlük peek, "kazandık durdur"
for day in range(1, 30):
    result = run_test(day)
    if result.p_value < 0.05:
        break  # PEEKING — Type I error massif
```

## Sequential Testing (Always-Valid Inference)

Her an bakabilirsin, istediğin an durabilirsin — istatistik bozulmaz.

Yöntemler:
- **mSPRT** (mixture Sequential Probability Ratio Test) — Optimizely
- **Group sequential boundaries** (Pocock, O'Brien-Fleming)
- **Bayesian** (posterior probability)

```python
# Statsig / Optimizely benzeri always-valid p-value (basit fikir)
# Gerçek implementasyon: mSPRT likelihood ratio
def sequential_p_value(successes_a, n_a, successes_b, n_b, phi=1):
    # Always-valid confidence sequence (Howard et al. 2021)
    # phi = prior strength
    import math
    delta = (successes_b / n_b) - (successes_a / n_a)
    var = successes_a/n_a*(1-successes_a/n_a)/n_a + \
          successes_b/n_b*(1-successes_b/n_b)/n_b
    radius = math.sqrt(2 * var * math.log(1 / 0.05) / phi)
    # |delta| > radius iken reject H0
    return abs(delta) > radius
```

Sequential test = startup kültürü dostu: hızlı karar, bilimsel dürüstlük.

## CUPED (Variance Reduction)

Deney öncesi kovaryant ile varyansı azalt → aynı sample size ile daha duyarlı,
ya da aynı MDE için **%50'ye kadar az** sample.

```python
# Y = deney metriği (revenue_during_exp)
# X = pre-experiment covariate (revenue_30d_before)
import numpy as np

theta = np.cov(y, x)[0, 1] / np.var(x)  # optimal theta
y_cuped = y - theta * (x - x.mean())
# y_cuped üstünde normal t-test yap → varyans küçülmüş
```

Microsoft araştırmasına göre: kullanıcı revenue gibi skewed metriklerde
**%30-50 sample size** tasarrufu.

## Stratified Sampling

Ülke, device, tenant gibi stratalara böl → arm'lar dengeli dağılsın.
Kritik tenant'ların eşit temsili = SRM (Sample Ratio Mismatch) önlenir.

## Switchback (Marketplace)

Uber/Lyft gibi marketplace'te user split interference yaratır
(treated driver untreated passenger'ı etkiler). Çözüm:
**zaman dilimi** bazlı switchback — 30 dk A, 30 dk B, randomize.

## Holdout Groups

Uzun vadeli etki ölçmek için sürekli %5 holdout.
"Tüm öneri algoritmaları kapalı" grubu 6 ay boyunca → kümülatif etki.

## MDE (Minimum Detectable Effect)

İş kararı: **en küçük anlamlı lift** nedir?
- 0.5% lift büyük şirkette milyon $
- 10% lift küçük startup'ta anlamsız (variance'ten büyük değil)

Sample size ~ 1/MDE² — MDE yarıya indirirsen sample 4 katına çıkar.

## Heterogeneous Treatment Effects (HTE)

Ortalama pozitif olabilir ama bir subgroup'a zarar verebilir.

```python
# Segmentlere göre ayrık analiz
for segment in ["new_users", "returning", "premium"]:
    effect = ate_for(segment)
    if effect.lower_ci < 0:
        alert(f"{segment} zarar görüyor")
```

Meta-learners: T-learner, X-learner, causal forests.

## Network / Interference

Sosyal ağlarda bir user'a yapılan tedavi komşuyu etkiler.
Çözümler:
- **Cluster randomization** — arkadaş grupları birlikte randomize
- **Ego-networks** — k-hop komşuları grup
- **Geo splits** — şehir/ülke bazlı

## Multiple Testing Correction

10 metriğe bakıyorsan %5 α, 10 testte en az birinde false positive olasılığı %40+.
- **Bonferroni** — α / k (konservatif)
- **Benjamini-Hochberg** — False Discovery Rate kontrolü (daha güçlü)

Primary metric **bir tane**, secondary guardrails ayrı.

## SRM (Sample Ratio Mismatch)

Trafik %50/%50 olmalıyken %49.3/%50.7 geldiyse → **analiz etme**.
Data pipeline bozuk, assignment buggy, bot trafiği olabilir.

```python
from scipy.stats import chisquare
observed = [49300, 50700]
expected = [50000, 50000]
_, p = chisquare(observed, expected)
if p < 0.001:
    raise Exception("SRM detected — investigate before analysis")
```

## Novelty vs Primacy

- **Novelty** — yeni tasarım ilk gün hype, sonra düşer → 2 hafta bekle
- **Primacy** — eski kullanıcı direnç gösterir, yavaş ısınır → 2 hafta bekle

Kural: en az **1–2 haftalık** business cycle'ı görmeden karar verme.

## Experiment Registry

Her deney pre-register edilir (hypothesis, metric, sample size, analysis plan).
HARKing (Hypothesizing After Results are Known) engellenir.

## Ters Örnek

```
WRONG:
  - Pazartesi başlat, Çarşamba p=0.04 gör, kazandık de
  - SRM check yok
  - Tek metric, guardrail yok
  - Novelty effect içinde karar
  → Sonraki ay metrics çöker, rollback

RIGHT:
  - Sequential test (always-valid)
  - CUPED variance reduction
  - Pre-registered sample size
  - SRM gate, HTE kontrolü
  - 2 hafta minimum, business cycle dahil
```

## Claude Kurallari

- **Peeking yok** — ya pre-registered sample size ya sequential test
- SRM (Sample Ratio Mismatch) kontrolü **zorunlu** — p<0.001 ise analiz durur
- Sample size hesabı baştan yapılır, MDE iş birimi kararıdır
- Primary metric **bir tane**, guardrails ayrı kategori
- Multiple testing için Benjamini-Hochberg (veya Bonferroni)
- Minimum 1–2 haftalık business cycle — novelty/primacy dahil
- CUPED ile varyans düşür — sample size kazanç fırsatı
- HTE analizi — ortalama pozitif ama subgroup zararda mı?
- Experiment registry ile pre-registration — HARKing engellenir
- Network effect olan ürünlerde cluster/geo split kullan
