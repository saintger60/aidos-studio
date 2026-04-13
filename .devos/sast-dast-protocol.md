---
id: sast-dast-protocol
title: SAST / DAST Protocol
triggers: [sast, dast, static analysis, semgrep, snyk, codeql, zap, security scan, vulnerability scan]
domains: [security, devops]
taskTypes: [security-review, infra-setup]
weight: 7
---

# SAST / DAST Protocol

## Static Analysis (SAST)

### Semgrep
- CI'da her PR'da çalıştır — blocking gate
- Ruleset: `p/security-audit`, `p/owasp-top-ten`, `p/secrets`
- Custom rule'lar: proje-spesifik pattern'ler için `rules/` klasörü

```yaml
# .semgrep.yml
rules:
  - id: no-hardcoded-secrets
    patterns:
      - pattern: $KEY = "..."
    message: Hardcoded secret detected
    severity: ERROR
    languages: [javascript, typescript, python]
```

### Snyk
- `snyk test` — dependency vulnerability tarama
- `snyk code test` — SAST (ücretli plan)
- `snyk container test` — Docker image tarama
- `.snyk` policy file ile false positive'leri yönet
- Severity threshold: `--severity-threshold=high` ile pipeline'ı block et

```bash
# CI entegrasyonu
snyk test --severity-threshold=high --json > snyk-report.json
snyk container test myapp:latest --file=Dockerfile
```

## SCA (Software Composition Analysis)

- `npm audit` / `pip-audit` / `trivy fs .` — dependency CVE tarama
- OWASP Dependency-Check: Java/multi-language projelerde
- License compliance: GPL lisanslı paket ekleme — legal review zorunlu
- Lock file commit et — `package-lock.json`, `poetry.lock`, `Cargo.lock`
- Dependabot veya Renovate: otomatik dependency update PR'ları

## Dynamic Analysis (DAST)

### OWASP ZAP
- Automated scan: staging env'e karşı
- API scan: OpenAPI spec ile `zap-api-scan.py`
- Authentication: ZAP'a session cookie veya Bearer token ver
- False positive management: `contexts/` klasörüne config kaydet

```bash
# Docker ile ZAP API scan
docker run -v $(pwd):/zap/wrk owasp/zap2docker-stable \
  zap-api-scan.py -t http://staging-api/openapi.json \
  -f openapi -r zap-report.html
```

### Nuclei
- Template tabanlı tarama: `nuclei -t cves/ -u https://staging.example.com`
- Custom template'ler: `templates/custom/` klasörü
- Staging'de çalıştır, production'da sadece pasif tarama

## Pipeline Entegrasyonu

```yaml
# GitHub Actions örneği
security-scan:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - name: Semgrep
      uses: semgrep/semgrep-action@v1
      with:
        config: p/security-audit
    - name: Snyk
      run: snyk test --severity-threshold=high
      env:
        SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
    - name: Trivy
      uses: aquasecurity/trivy-action@master
      with:
        scan-type: fs
        severity: HIGH,CRITICAL
        exit-code: 1
```

## Tarama Sırası ve Gate Mantığı

1. SAST (Semgrep/Snyk Code) — build aşamasında
2. SCA (snyk test / trivy) — build sonrası, image öncesi
3. Container scan (trivy image) — registry push öncesi
4. DAST (ZAP) — staging deploy sonrası, production öncesi

---

## Claude Kurallari

1. SAST taraması olmadan PR merge etme — CI gate zorunlu.
2. `HIGH` ve `CRITICAL` bulguları blocking — `MEDIUM` sadece warning.
3. Snyk/Dependabot alert'lerini 7 gün içinde kapat veya exception ekle.
4. DAST'ı sadece staging'de çalıştır — production'a aktif tarama yapma.
5. False positive'leri suppress etmek için yorum + ticket numarası ekle.
6. Container base image her hafta taranmalı — stale image'a izin verme.
7. Lock file commit edilmemişse pipeline fail et.
