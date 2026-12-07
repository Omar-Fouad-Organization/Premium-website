# Phase 13: exhibitor readiness evidence

Status: application workflow verified locally, 3 December 2026; live document activation remains blocked by real scanner prerequisites. Draft PR 4 remains unmerged. Existing public design, bilingual presentation, CMS, registration and portal infrastructure are retained.

## Existing integration extended

`ReadinessChecklist` uses the existing portal context, upload endpoint, private media storage and durable command outbox. ERP supplies the current requirement/result versions and authoritative exhibitor, membership, exhibition, deal, client and booth scope through the signed gateway. The browser never supplies authoritative ownership or scan results.

Only PDF evidence up to 2 MiB is accepted. A new nullable `portal_media.readiness_context` encrypts the exact server-derived scope. Bytes stay behind random private quarantine paths and the existing verified-scanner release gate. The status endpoint is scoped to the current authenticated owner; a clean status alone does not acknowledge ERP submission. The existing outbox/receipt protocol must confirm the command. A readiness-bound file cannot be repurposed into a public/business-profile asset or downloaded through the legacy staff delegation purpose.

ERP stores immutable revision associations, review history and readiness decisions. Website signed media delegation accepts two narrow new purposes after existing signature/nonce checks: `readiness.verify` returns bounded metadata; `readiness.download` requires exact scope, expected hash, clean claim and employee attribution. Each release verifies current stored bytes. Private file URLs, internal review reasons, backend keys and scanner credentials are never returned to the browser. Archiving retains bytes and adds a readiness archival event; an archived/currently unavailable file cannot complete readiness.

The existing checklist cards add upload/replace, scan-status check and submit controls in English and Arabic. Old revision history and organizer download links remain in ERP's existing exhibition readiness section. No replacement dashboard, new commercial journey or automatic approval is introduced.

## Deployment and recovery

Keep `READINESS_DOCUMENTS_ENABLED=false` until both applications, approved real scanning and delivery/storage prerequisites are verified. The website migration `2026_12_02_000001_add_readiness_media_context.php` adds only a nullable column; ERP's companion migration adds a separate revision table. Schema writes require the owner's separately granted staging approval, verified exact database identities and paired recoverable backups. Apply schema first, then compatible website/ERP code. Preserve Basic authentication, original APP_KEYs, shared storage, `/ERP/` routing, CMS protected-origin correction, prior releases and populated Phase 12 recovery databases.

Previous code tolerates this additive schema while the new feature remains off. After real readiness submissions exist, older code must not be restored blindly: freeze readiness writes and private evidence delivery or keep compatible guards/backports. The migration refuses to drop populated context. Never bypass that guard or delete files/history. Include both schemas, private files and the original independent application encryption keys in encrypted backup inventories. Restore onto new disposable databases; same-server recovery does not establish offsite disaster recovery.

## Scanner limitations

No real approved scanner has been verified for staging. Application tests use explicit isolated scanner doubles, including a TLS PING/INSTREAM protocol fixture with certificate verification; this is not malware-engine validation. The live flag remains false. Obtain an administrator-approved private TLS clamd endpoint, CA/hostname trust, engine/signature freshness and resource limits. Verify clean/safe-infected/corrupt files, unavailable service, invalid TLS, hash mismatch, restart/retry and bounded queue recovery before separate feature activation. Root installation, new service ports/firewall settings and operational activation need separate authorization. Do not publish the scanner or weaken TLS.

Offsite encrypted backup destination/restore and real scanner validation remain release prerequisites. No merge, commercial registration or operational matchmaking activation is authorized.

## Results

Actual local verification on the reviewed Phase 13 code and Laravel 13.43.0: **97 Laravel tests / 662 assertions**, **25 frontend tests**, TypeScript and production build passed. Fresh locked Composer and full/runtime npm audits return zero advisories. Only Laravel framework changed in the PHP lock (13.40.0 → 13.43.0), addressing the newly indexed [empty-key validation advisory](https://github.com/advisories/GHSA-cq3g-fj94-c8p3); no framework major or frontend dependency changed.

The paired real HTTP/session/signature/queue test passed **46 assertions**, including the browser cycle from upload to organizer approval, authoritative portal refresh, Arabic/mobile presentation and unchanged monitored business records. The scanner was an isolated certificate-verified TLS protocol double. Encrypted backups of both synthetic databases were restored to newly created targets; **186 foreign keys had zero orphans**, three private files matched their hashes, and original encrypted contexts decrypted and matched the restored associations/clean scan claims. Backup authentication is byte-exact. Restored schema and INSERT SQL hashes match after normalizing MySQL's redundant explicit column charset representation; no values or collations are removed from comparison.

The instrumented local Chrome did not emit native attachment download events (a minimal attachment probe also returned 204). The authenticated browser request to the actual link returned 200 with attachment headers and matching PDF SHA-256; native download-event behavior is a stated local automation limitation.

GitHub Actions results must be read on the exact final commit in [Draft PR 4](https://github.com/Omar-Fouad-Organization/Premium-website/pull/4); local results above do not claim CI success. The companion ERP CI checks out this reviewed website revision and runs the actual paired HTTP test against a second disposable database, sequentially within its suite. Protected-staging source identities, schema/preservation and HTTPS results are recorded in the PR handover after authorized publication. Synthetic test results do not establish a completed online document flow; real scanning remains unavailable and the live flag stays false.
