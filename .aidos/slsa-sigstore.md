---
id: slsa-sigstore
title: Supply Chain Security (SLSA, Sigstore)
triggers: [slsa, sigstore, sbom, cosign, supply chain, provenance, signed artifacts, attestation]
domains: [security, devops]
taskTypes: [security-review, infra-setup]
weight: 6
---

# Supply Chain Security (SLSA, Sigstore, SBOM)

> SolarWinds, xz, leftpad — supply chain #1 attack vector. 2026'da artik optional degil.

## Why It Matters

- **SolarWinds (2020)**: build system kompromize → 18,000 kurum enfekte.
- **Codecov (2021)**: bash uploader modifiye → credential leak.
- **log4shell (2021)**: transitive dep kritik CVE, her yerde.
- **xz backdoor (2024)**: upstream maintainer social engineering → 2 yil planli backdoor.
- **npm left-pad (2016)**: dep unpublish → yarim internet durdu.

Saldirgan senin kodunu degil, **bagimliliklarini** / **build pipeline'ini** hedefliyor.

## SLSA Framework (Supply-chain Levels for Software Artifacts)

`slsa.dev` — artifact integrity guarantees maturity model.

### SLSA Level 0
No guarantees. Baseline.

### SLSA Level 1
- Build is scripted (Makefile, CI workflow)
- **Provenance** generated: "Who built this? From which source? How?"
- Provenance not yet tamper-proof

### SLSA Level 2
- Hosted build service (GitHub Actions, GitLab CI)
- Authenticated provenance (signed by build service)
- Source version-controlled

### SLSA Level 3
- Source and build integrity enforced
- Build service **hardened** (non-falsifiable provenance)
- Isolation between builds

### SLSA Level 4
- Hermetic builds (no network access)
- **Reproducible** (bit-for-bit identical rebuilds)
- Two-person review for source + build config

## Reaching Each Level — Reality

```yaml
# GitHub Actions with SLSA provenance (Level 3 attainable)
name: release
on:
  push:
    tags: ["v*"]

permissions:
  id-token: write     # OIDC for keyless signing
  contents: write
  attestations: write

jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      digest: ${{ steps.hash.outputs.digest }}
    steps:
      - uses: actions/checkout@v4
      - run: make build
      - id: hash
        run: echo "digest=$(sha256sum dist/app | awk '{print $1}')" >> $GITHUB_OUTPUT

  provenance:
    needs: build
    uses: slsa-framework/slsa-github-generator/.github/workflows/generator_generic_slsa3.yml@v2.0.0
    with:
      base64-subjects: ${{ needs.build.outputs.digest }}
```

## Sigstore — Free Keyless Signing

Sigstore = sign code without managing keys. OIDC identity-based.

### Components

- **cosign** — sign/verify containers, blobs, SBOMs.
- **Fulcio** — short-lived certificate authority, issues cert based on OIDC (GitHub Actions, Google, etc).
- **Rekor** — append-only transparency log (certificate transparency for software).

### Sign a container (keyless)

```bash
# CI'da, GITHUB_TOKEN OIDC identity olarak kullanilir
export COSIGN_EXPERIMENTAL=1
cosign sign ghcr.io/acme/api@sha256:abc123...
# Fulcio'dan 10dk'lik cert, Rekor'a log entry
```

### Verify

```bash
cosign verify ghcr.io/acme/api@sha256:abc123... \
  --certificate-identity "https://github.com/acme/api/.github/workflows/release.yml@refs/tags/v1.2.0" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com"
```

Signature valid + Fulcio cert valid + identity matches → trust.

## SBOM (Software Bill of Materials)

Artifact icindeki tum component'lerin listesi. CVE gelince "etkilendik mi?" sorusunu dakikalar icinde cevaplar.

### Formats

- **CycloneDX** (OWASP) — JSON/XML/Protobuf, supply chain + vulnerability focused.
- **SPDX** (Linux Foundation) — license + component, ISO standard.

Ikisi de endustri kabul gorur. CycloneDX daha security-oriented.

### Generate with syft

```bash
# Container icin SBOM
syft ghcr.io/acme/api:1.2.0 -o cyclonedx-json > sbom.cdx.json

# Imza at + Rekor'a kaydet
cosign attest --predicate sbom.cdx.json \
  --type cyclonedx \
  ghcr.io/acme/api@sha256:abc...
```

### Scan for CVEs

```bash
# Trivy hem image hem SBOM tarar
trivy sbom sbom.cdx.json --severity HIGH,CRITICAL --exit-code 1
```

Her release'de SBOM **zorunlu**. Kullanicilar icin publish et (vendor artifact).

## Dependency Pinning

### Wrong

```json
// package.json — ranges
{
  "dependencies": {
    "express": "^4.18.0",      // ^ = 4.x.x, istedigi patch/minor
    "lodash": "~4.17.0"        // ~ = 4.17.x
  }
}
```

Lock file olsa bile, clean install farkli deps getirebilir.

### Right

```json
{
  "dependencies": {
    "express": "4.18.2",       // exact
    "lodash": "4.17.21"
  }
}
```

**Lock file commit edilmeli** (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `poetry.lock`, `Cargo.lock`, `go.sum`). CI `--frozen-lockfile` / `npm ci` kullanmali.

### Hash verification

```
# pip
pip install --require-hashes -r requirements.txt

# requirements.txt
requests==2.31.0 \
    --hash=sha256:58cd2187c01e70e6e26505bca751777aa9f2ee0b7f4300988b709f44e013003f
```

### Automated updates — controlled

- **Renovate** / **Dependabot** — PR otomatik, manuel review + CI gate.
- Auto-merge SADECE: patch-level, test gecti, low-risk manifest (lockfile only).

## CI Secret Scanning

```yaml
- name: gitleaks
  uses: gitleaks/gitleaks-action@v2
  env:
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}

- name: trufflehog (verified only)
  uses: trufflesecurity/trufflehog@main
  with:
    extra_args: --only-verified
```

`trufflehog --only-verified` = sadece gercekten API'ye baglanip dogrulanan secret'lari rapor eder → false positive dusuk.

**GitHub Push Protection**: repo ayar → secret scanning → push protection AC. Developer `git push` aninda bloklanir.

## Container Scanning

- **Trivy** (Aqua, free) — default oneri, best-in-class.
- **Grype** (Anchore, free)
- **Snyk** (commercial, polished)

```yaml
- name: Trivy scan
  uses: aquasecurity/trivy-action@master
  with:
    image-ref: ghcr.io/acme/api:${{ github.sha }}
    severity: HIGH,CRITICAL
    exit-code: 1         # block merge
    ignore-unfixed: true # fix yoksa dismiss (action alamazsin)
```

## License Compliance

- **FOSSA** — commercial, rich UI
- **licensee** (GitHub) — open source
- **license-finder** — CLI

GPL'i accidentally MIT projeye almak = legal mayhem. CI'da license policy enforce.

## Reproducible Builds

Ayni kaynak → ayni binary, byte-for-byte. Mumkun kilar:
- SLSA L4
- `reproducible-builds.org` guidelines
- Determinism: no timestamps, no uuid, no hostname, sorted file lists
- Go, Rust gercege yakin; Docker layer zor (base image mtimes).

## Wrong vs Right

```
WRONG:
- package.json'da ^4.18.0, lock yok
- Docker latest base image, hash yok
- SBOM yok, release notlari "new version" diyor
- gitleaks yok, Slack'te plain API key
- CVE scan yok, Log4shell gelene kadar uyuyor
```

```
RIGHT:
- Exact pinning + lockfile + npm ci
- Base image @sha256:... digest
- Every release: SBOM (syft) + cosign sign + Rekor log
- CI: gitleaks + trivy + FOSSA + Infracost + SLSA provenance
- Renovate auto-PR, CI gates, manual review for majors
```

## CI Gate Checklist

Merge blocker patterns:

- [ ] Secret scan: 0 verified findings
- [ ] Trivy: 0 HIGH/CRITICAL with fix available
- [ ] License check: no GPL/AGPL unless allowlisted
- [ ] SBOM generated + attached to release
- [ ] Image signed via cosign + Rekor entry
- [ ] Provenance attestation (SLSA L2+)
- [ ] Unpinned dep detected → block
- [ ] Lockfile changed without `package.json` → suspicious, flag

## Claude Kurallari

- **Her zaman** deps exact-pin + lockfile commit; CI `--frozen-lockfile`.
- **Her zaman** container base image `@sha256:...` digest ile referansla, `latest` asla.
- **Her zaman** release'e SBOM (CycloneDX) ekle, syft ile generate et.
- **Her zaman** container imajini cosign keyless ile imzala, Rekor'a log'la.
- **Her zaman** CI'da Trivy HIGH/CRITICAL gate, fix-available filter acik.
- **Her zaman** gitleaks / trufflehog PR check ekle; push protection acik.
- **Asla** auto-merge major version bump; patch-only + test passing icin OK.
- **Asla** secret'i environment variable olarak unencrypted commit etme; sealed-secrets / vault.
- SLSA L3 hedefle GitHub Actions projelerinde (slsa-github-generator action hazir).
- License policy Erklar (GPL blocked by default SaaS icin) CI'da zorla.
