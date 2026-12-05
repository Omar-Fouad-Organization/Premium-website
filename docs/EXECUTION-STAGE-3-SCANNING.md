# Execution Stage 3 — actual private ClamAV scanning

2026-12-05. Real engine tests have passed; code publication and document activation are **pending final CI and deployment checks**. Do not infer active document uploads from the infrastructure results below. Existing Phase 13 workflows are retained; no migrations or frontend code changes are introduced; the two development-tool security patches below are the only dependency changes.

## Verified infrastructure

Horizon has no noninteractive sudo. The cPanel ClamAV UI package was present but no engine/binary/service was installed. An account-private installation was possible without root: the official Cisco Talos **ClamAV 1.4.7 LTS** x86_64 RPM payload was verified against its official GitHub release digest **22c59e4ee04a8d5632234f695245f2963c4dccaf6cd7b45c9ae06b175f810512**, then extracted beneath `/home/horizon/greenlife-releases/scanner/engine-1.4.7`. No RPM scripts were run, no system packages changed, and no Exim/mail integration was enabled. AlmaLinux 8.10 / glibc 2.28 compatibility was verified by actually running the engine.

Freshclam authenticated and tested official daily/main/bytecode databases: daily **28202**, signature timestamp **2026-12-05 06:24:21 UTC**, main 63, bytecode 339. Real clamd VERSION returned `ClamAV 1.4.7/28202/Sat Dec 5 06:24:21 2026`.

The real daemon uses a private mode-0600 Unix socket, never a public TCP port. A supervised stunnel proxy listens only on **127.0.0.1:13310** and requires mutual TLS through a dedicated private CA. Both chain and server IP identity verification passed; unauthenticated clients are rejected. CA/private keys remain outside the web root, with account-private permissions. The app supports optional paired client-certificate/key paths while retaining certificate verification. No insecure TLS fallback was added.

Resource controls: two scan threads, four queued scans, 2 MiB stream/file size, 16 MiB expanded scan budget, 12 recursion depth, 1000 embedded files, 8s engine scan-time limit, 4 GiB virtual-memory ceiling, no core dumps and lowered scheduling priority. Concurrent database reload is disabled to limit peak RAM. Server had about 4 GiB MemAvailable after warm-up; memory/capacity must be monitored as traffic grows. Freshclam checks 12 times daily; clamd checks updates every 300s. Supervisor restarts failed services; the existing account supervisor watchdog restores it within five minutes after host boot. Logs are bounded/rotated and do not contain uploaded document contents.

Hourly supervised certificate maintenance renews 90-day leaf certificates within seven days of expiry and restarts only the TLS proxy. Private CA expiry triggers a rotation notice/failure 30 days ahead. CA validity is two years; manual trust-root rotation remains an administrator responsibility. Existing application encryption/service keys were never rotated.

## Confirmed defects and narrowly scoped corrections

- `PortalEvidence` previously replaced the upload SHA-256 with the current quarantine bytes. A genuine regression on the previous code turned same-length tampered bytes into `clean`. It now checks stored byte count and original SHA-256 before any scan, preserves that original digest and quarantines a mismatch with `evidence_integrity`.
- PING alone cannot prove current signatures. `ClamAvSignatureHealth` now requires a valid loaded-database VERSION timestamp no older than 48 hours, with at most five minutes of clock tolerance. Missing/malformed/future/stale versions fail closed. UTC is explicitly used in the approved daemon environment. `FailIfCvdOlderThan 2` also prevents stale startup.
- TLS failures after connection establishment previously surfaced a PHP warning/exception. An actual missing-client-certificate test reproduced this. Scanner health now maps that failure to a sanitized unavailable/503 result; no file content or provider detail is exposed.

Private storage was correctly configured outside public_html but its empty participant-private directory did not yet exist. The expected shared Website storage parent and nonpublic disk were checked before creating that empty directory mode 0700. No existing files were replaced.

Dedicated participant-evidence queue and bounded quarantine recovery sweep were added under the existing account supervisor. They wait for all document/scanning/verified gates and real scanner health, resolve the current protected Website release, and do not consume mail or other queues. A process RUNNING state alone is not treated as scanner readiness.

## Actual verification so far

- Real engine via private mTLS: PING/PONG, VERSION, clean synthetic PDF and recognized harmless EICAR rejection passed.
- Actual Laravel client against that engine: **8 checks passed** — verified mTLS/current VERSION, clean INSTREAM, EICAR rejection, >2 MiB rejection, invalid server trust rejection, mandatory client identity, unavailable scanner fail-closed, and stale-timestamp policy rejection. The stale-version case is a synthetic policy input, not falsification of the operational database's timestamp.
- Focused signature/evidence regressions: **16 tests / 86 assertions passed** before the additional opt-in restart test. Original tamper regression failed as expected on old code and passed after the correction.
- Actual job outage/recovery: **1 test / 15 assertions passed** using a pending file in a disposable local database and the genuine private engine. clamd was stopped, the job retained quarantine/unavailable state, then restarted; after actual signature/mTLS readiness and simulated passage of the synthetic retry delay, the original job became clean. Duplicate execution did not add another release/scan result. No operational row was created or changed. Initial test readiness based only on supervisor start was insufficient and was corrected to wait for actual health.
- Real paired HTTP/session/signature workflow plus Chrome: **1 test / 54 assertions, six browser steps passed**. Independent synthetic ERP/Website databases and accounts uploaded/quarantined/scanned, signed associated, downloaded/reviewed, requested changes, replaced and approved the current immutable revision. Browser checked original Portal/ERP controls, authoritative readiness refresh, Arabic and mobile. The real engine was reached through verified SSH loopback forwarding and an ephemeral one-day mTLS identity, not a protocol double. Normal CI retains its explicitly labeled isolated protocol fixture and never contacts this server.
- Native instrumented Chrome attachment events remain unreliable; the actual authenticated download route returned an attachment and the exact uploaded SHA-256, as in Phase 13. No native download-event pass is claimed.
- One repeat returned pending during negative scanner probes; quarantine remained fail-closed. A subsequent sequential real-engine browser cycle passed with no API/JavaScript errors. Operational activation requires fresh stable health again.
- Deployed Phase 13 service files matched the prior effective source manifests. Both additive schemas exist; documents/scanning/verified/sandbox flags were false. No live evidence rows or ERP document revisions existed at inspection. Existing exhibitor relationships were read only.
- Paired encrypted Stage 3 preconfiguration backups were authenticated; the Stage 1 preservation guard passed after infrastructure/storage setup. It confirmed unchanged schemas, business records, original private assets, application keys, access rules and prior audits.

## Publication/activation gate and rollback

Pending: final focused results, exact green CI/source SHAs, protected Website publication, encrypted backup of scanner configuration/CA material, explicit effective flag update, final worker/health checks and deployed-origin read-only browser smoke. Do not enable documents before these succeed. No real exhibitor account/file will be used for acceptance; all workflow mutations remain in disposable fixtures.

Reuse existing protected publisher, mount/branding patches, shared env/storage and old releases. Update only scanner paths/settings and the required document/scanning flags after validation. External QR, transactional email and unrelated features stay unchanged. Feature rollback disables document/scanner gates and pauses dedicated evidence processing; preserve all revisions, files, hashes and keys. Once submissions exist, never roll back to code that counts approval without current evidence: use compatible roll-forward or freeze readiness/private delivery first. Never remove populated Phase 13 schema/history.

No merge or commercial launch is authorized. Final activation status and actual published revision will be appended after completion.

Sources: [official 1.4.7 release](https://github.com/Cisco-Talos/clamav/releases/tag/clamav-1.4.7), [clamd options](https://raw.githubusercontent.com/Cisco-Talos/clamav/clamav-1.4.7/etc/clamd.conf.sample), [stunnel mutual TLS](https://www.stunnel.org/auth.html).

## CI dependency gate — targeted development-tool patches

The first new CI run passed all 111 Laravel tests / 709 assertions (one opt-in real-engine test skipped in CI), but its frontend audit rejected two newly indexed advisories: GHSA-w3gc-668g-rf8f (cross-spawn) and GHSA-3924-r96c-gp9w (minimatch). Existing overrides were tightened only to cross-spawn 7.1.1 and minimatch 11.0.10 in both repositories. Exactly those two existing lock records changed; React, Vite, runtime packages, framework locks and application UI are unchanged. Clean npm ci, full/runtime audits with zero advisories, original frontend tests, TypeScript and protected-mount builds passed locally. Final CI is awaited on these corrected immutable revisions. No audit suppression or broad npm audit fix was used.
