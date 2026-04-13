---
id: differential-privacy
title: Differential Privacy + k-Anonymity
triggers: [differential privacy, k-anonymity, pseudonymization, anonymize, privacy, pii, epsilon, noise]
domains: [privacy, security, data]
taskTypes: [security-review, feature]
weight: 6
---

# Differential Privacy + k-Anonymity + Pseudonymization

## Why Privacy Techniques Matter Beyond GDPR

Legal compliance is the floor, not the ceiling. Real privacy engineering
protects against:
- Re-identification attacks on "anonymized" data
- Insider data curiosity
- Breach blast radius
- Future regulation (privacy laws tighten, never loosen)

## Anonymization vs Pseudonymization

| Technique | Reversible | GDPR status |
|-----------|-----------|-------------|
| Anonymization | No — all PII irreversibly removed | Not personal data |
| Pseudonymization | Yes, with separate key | Still personal data, but with safeguards |

**Most real-world "anonymization" is actually pseudonymization.** True
anonymization is extremely hard (Netflix Prize dataset was re-identified).

## k-Anonymity

Each record must be indistinguishable from at least **k-1** others on the
**quasi-identifiers** (zip + age + gender combined can uniquely identify).

- **Generalization** — `age 27` -> `age 20-30`
- **Suppression** — remove rare values
- **k=5** means each group has at least 5 people

```python
# k-anonymity ornegi — pandas ile generalization
df['age_group'] = pd.cut(df['age'], bins=[0, 20, 30, 40, 50, 100],
                         labels=['<20', '20-30', '30-40', '40-50', '50+'])
df['zip3'] = df['zip'].str[:3]  # 34567 -> 345

# k kontrol: her quasi-identifier kombinasyonunda en az 5 kayit olmali
groups = df.groupby(['age_group', 'zip3', 'gender']).size()
assert groups.min() >= 5, "k-anonymity ihlal edildi"
```

### Risks Even with k-Anonymity
- **Homogeneity attack** — if all k records share the sensitive value (e.g., all 5 have cancer), grouping doesn't help
- **Background knowledge attack** — attacker knows target's zip + age from other source

## l-Diversity

Extends k-anonymity: each group must have at least **l diverse values** of the
sensitive attribute. Mitigates homogeneity attack.

## t-Closeness

Even stronger: the distribution of the sensitive attribute within each group
must be close (within threshold **t**) to the overall distribution.

## Differential Privacy (DP)

Mathematical guarantee: query output is **nearly identical** whether any
single record is in the dataset. Formalized by Cynthia Dwork.

- **Epsilon (ε)** — privacy budget, smaller = more private
- **Laplace mechanism** — add Laplace-distributed noise
- **Gaussian mechanism** — gives `(ε,δ)`-DP

```python
# Basit Laplace mechanism — count query'ye noise ekle
import numpy as np
def dp_count(true_count: int, epsilon: float) -> int:
    # Sensitivity = 1 (bir kisi eklemek count'u en fazla 1 degistirir)
    return max(0, int(true_count + np.random.laplace(0, 1/epsilon)))
```

Libraries: Google differential-privacy, Microsoft SmartNoise, OpenDP, IBM
Diffprivlib, TensorFlow Privacy. Used in prod by Apple (iOS telemetry),
Google (Chrome stats), US Census 2020.

## Aggregation Only

DP works for **aggregate queries** (counts, sums, averages). Individual lookup
(`SELECT * WHERE id = 42`) is not DP — it exposes the record.

## Privacy Budget Management

Every DP query consumes budget. Once exhausted, no more queries allowed (or
results become too noisy to be useful).

```python
class PrivacyBudget:
    def __init__(self, total: float):
        self.total = total
        self.spent = 0.0

    def spend(self, epsilon: float):
        if self.spent + epsilon > self.total:
            raise ValueError("Privacy budget exhausted")
        self.spent += epsilon
```

## Accuracy vs Privacy Trade-off

- Small ε (0.1) = strong privacy, lots of noise, bad for small aggregates
- Large ε (10) = weak privacy, accurate answers
- Typical prod: ε between 0.5 and 5 per query

## Pseudonymization Techniques

### Hashing (with salt)

```python
import hashlib

SALT = os.environ["PSEUDONYM_SALT"]  # separate, rotatable

def pseudonymize_email(email: str) -> str:
    # Salt olmadan rainbow table saldirisi mumkun
    return hashlib.sha256((SALT + email.lower()).encode()).hexdigest()
```

### Tokenization

Replace PII with random token; keep lookup table in a separate vault.

### Format-Preserving Encryption (FPE)

Encrypted value has same format (credit card stays 16 digits). Useful for
legacy systems that validate format.

## Re-Identification Risks

- **Netflix Prize** — "anonymized" ratings + IMDB = identifiable users
- **AOL search logs** — queries revealed identity via search patterns
- **NYC taxi data** — hashed medallions brute-forced (~600k values)

Defense in depth: pseudonymize + minimize + DP on aggregates + access controls.

## Wrong: Unsalted hash

```python
# KOTU — rainbow table ile ters cevrilebilir
def bad_pseudonymize(email: str) -> str:
    return hashlib.md5(email.encode()).hexdigest()
    # 1. md5 kirik
    # 2. salt yok -> rainbow table
    # 3. tum sistem ayni algoritmada
```

## Right: Salted hash + vault + DP on aggregates

```python
# IYI — salted sha256, salt ayri vault'ta, aggregate sorgu DP ile
import os, hashlib, numpy as np
SALT = os.environ["PSEUDONYM_SALT"]  # Ayri vault, dondurulebilir

def pseudonymize(email: str) -> str:
    return hashlib.sha256(f"{SALT}:{email.lower()}".encode()).hexdigest()

def count_active_dp(epsilon: float = 1.0) -> int:
    true_count = db.execute("SELECT COUNT(*) FROM users WHERE active = true")
    return max(0, int(true_count + np.random.laplace(0, 1/epsilon)))
```

## Claude Kurallari

- Hash'e mutlaka salt ekle, salt'i ayri vault'ta tut ve donebilir yap
- MD5/SHA1 kullanma — en az SHA256 veya Argon2 (sifre icin)
- k-anonymity icin `k >= 5` hedefle, quasi-identifier'lari generalize et
- Sensitive attribute homojen oluyorsa l-diversity kullan
- Aggregate query'lere DP uygula — Laplace/Gaussian noise
- Privacy budget (epsilon) tut ve her sorguda dus — tukendiginde sorgu reddet
- Individual lookup icin DP kullanma — sadece aggregate'te anlamli
- Pseudonymization'i "anonymization" olarak sunma — GDPR hala personal data sayiyor
- Re-identification riski icin defense-in-depth: pseudonym + DP + access control + minimizasyon
- Yeni dataset release'den once re-identification test et (Netflix Prize dersini unutma)
