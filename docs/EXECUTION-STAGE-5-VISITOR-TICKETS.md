# Stage 5 Website companion — private visitor ticket access

This companion extends existing public registrations, private receipts, the durable intake outbox and the dedicated participant SMTP mailer. It does not create another public visitor CRM or replace the Website design/CMS. Keep this PR Draft and unmerged.

The authoritative technical contract, gate/staff operations, security boundaries, data ownership, event approval, migration/rollback and test results are maintained in [the ERP Stage 5 handover](https://github.com/Omar-Fouad-Organization/Space-Crm-erp-system-NEW/blob/codex/phase-6-participant-portal-api/docs/EXECUTION-STAGE-5-VISITOR-TICKETS.md).

Website additions:

- `visitor_ticket_deliveries`, an additive durable ticket-access mail intent; hashed access keys and short-lived encrypted preparation keys, explicit SMTP/recipient distinction, no ambiguous automatic resend.
- Nullable indexed `public_submissions.visitor_recovery_hash` for new accepted visitor registrations only; no historical payload rewrite/backfill or unsolicited campaign.
- Receipt-authorized ticket view/resend, private-fragment ticket access and anti-enumeration recovery. The fragment is removed before React effects; no secret in query parameters, browser storage, analytics or logs.
- Authenticated backend `visitor-proof` checks local withdrawal/status/date immediately at the gate, even while outbox delivery is pending. Its body/target/nonce/timestamp boundary uses the existing intake contract; it returns no visitor PII/QR token.
- Existing registration acknowledgement enqueues an independent initial mail intent only when approved mail is ready. ERP's event-specific automatic-delivery cutoff prevents sending old outbox records after activation.
- Original native public receipt and status layouts display a protected first-party QR in Arabic/English; existing headers/footer/global design tokens and CMS preserved.

Default flags are all false: `VISITOR_TICKETS_ENABLED`, `VISITOR_TICKET_DELIVERY_ENABLED`, `VISITOR_TICKET_MAIL_VERIFIED`, `VISITOR_TICKET_TEMPLATES_APPROVED`. ERP event and admission switches are independently off. No feature activation or public registration-date opening is part of this disabled rollout.

Verified hosted baseline, 7 December 2026: Website source `cf8bb36c058a281f330c1157a2fd687d81f5ce38`, default mailer `array`, not a verified real SMTP provider. The separately hosted email server access is still outstanding. Do not claim real email was sent/delivered; Stage 2 live sender/inbox/header testing and event/template approval are required before transactional mail activation.

Local focused verification initially passed 21 tests / 154 assertions; the real paired ERP/Website HTTP and Chromium test passed 46 assertions with generated QR camera video, grant/denial, duplicates, offline refusal and Arabic/English mobile rendering. Full regression/CI, the final cutoff case, recovery and actual disabled rollout results are pending and will be appended after verification. No operational ticket, attendee message or fabricated attendance has been created.
