---
id: pr-template
title: Communication & Handoff Protocols
triggers: [pr template, handoff, communication, documentation, transition]
domains: [process, documentation]
taskTypes: [docs]
weight: 3
---

# Communication & Handoff Protocols

## Pull Request Template

> `.github/pull_request_template.md` olarak olusturulur.

```markdown
## Summary
<!-- 1-3 bullet points: what changed and why -->

## Type
- [ ] Feature
- [ ] Bug fix
- [ ] Refactor
- [ ] Test
- [ ] Docs
- [ ] Config

## Changes
<!-- List specific files/components changed -->

## Screenshots
<!-- UI changes icin before/after screenshot -->

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing done
- [ ] Gate passes (`npm run gate:dev`)

## Checklist
- [ ] No console.log or debug code
- [ ] No hardcoded secrets
- [ ] Accessible (keyboard nav, screen reader, contrast)
- [ ] Responsive (mobile, tablet, desktop)
- [ ] i18n strings in locale files (no hardcoded text)
- [ ] Error handling (no silent catches)
- [ ] Loading states implemented
- [ ] Documentation updated (if needed)

## Related
<!-- Link to issue, PRD, design, or related PR -->
```

## Changelog Format

> CHANGELOG.md — [Keep a Changelog](https://keepachangelog.com/) formati.

```markdown
# Changelog

## [Unreleased]

### Added
- New feature description (#PR_NUMBER)

### Changed
- Updated behavior description (#PR_NUMBER)

### Fixed
- Bug fix description (#PR_NUMBER)

### Removed
- Removed feature description (#PR_NUMBER)

## [1.0.0] - 2026-04-11

### Added
- Initial release
- User authentication (email + OAuth)
- Product listing with search
- Shopping cart
```

## Release Notes Template

```markdown
# Release v{VERSION}

## Highlights
- **Feature Name**: Brief description of the most impactful change

## What's New
- Feature 1 description
- Feature 2 description

## Improvements
- Improvement 1
- Improvement 2

## Bug Fixes
- Fixed issue where [description] (#ISSUE)

## Breaking Changes
- [If any] Description + migration guide

## Upgrade Guide
1. Step 1
2. Step 2
```

## Post-Mortem Template

> Incident sonrasi olusturulur.

```markdown
# Post-Mortem: {INCIDENT_TITLE}

**Date:** {DATE}
**Duration:** {START} — {END} ({TOTAL_DURATION})
**Severity:** P0/P1/P2/P3
**Author:** {NAME}

## Summary
One paragraph: what happened, impact, resolution.

## Timeline
| Time | Event |
|------|-------|
| HH:MM | First alert triggered |
| HH:MM | Team acknowledged |
| HH:MM | Root cause identified |
| HH:MM | Fix deployed |
| HH:MM | Service restored |

## Root Cause
Technical explanation of what went wrong.

## Impact
- Users affected: {COUNT}
- Duration: {MINUTES}
- Revenue impact: {AMOUNT or N/A}
- Data loss: {YES/NO}

## Resolution
What was done to fix the issue.

## Action Items
| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| Fix X | @name | YYYY-MM-DD | [ ] |
| Add monitoring for Y | @name | YYYY-MM-DD | [ ] |
| Update runbook for Z | @name | YYYY-MM-DD | [ ] |

## Lessons Learned
- What went well
- What went poorly
- Where we got lucky
```

## Issue Template

```markdown
## Bug Report

**Describe the bug:**

**Steps to reproduce:**
1.
2.
3.

**Expected behavior:**

**Actual behavior:**

**Screenshots:**

**Environment:**
- OS:
- Browser:
- Version:
```

## Claude Kurallari

1. Her PR -> template'e uygun description ZORUNLU
2. User-facing degisiklik -> CHANGELOG.md guncelle
3. Release -> release notes olustur
4. Incident -> post-mortem template kullan
5. Her proje init'inde -> .github/pull_request_template.md olustur
