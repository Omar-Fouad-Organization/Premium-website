# Public visitor statistics visibility

Owner instruction, 2026-12-07: hide visitor/audience numbers until a further explicit instruction before the exhibition.

The public home, exhibitor and sponsor pages filter visitor counts, qualified audience / purchase-intent statistics and attendance figures using src/lib/publicStatistics.ts. The exhibitor audience percentage block is not mounted while the flag is false. Original sections, classes, images, forms and bilingual CMS content are retained. No registration form, API or ERP metric is disabled. No CMS record is edited.

SHOW_PUBLIC_VISITOR_STATISTICS is false in the committed build. Re-enabling publication requires a reviewed code change and explicit owner instruction; existing placeholders and sample percentages must be reviewed against verified figures first. There is no date-based automatic activation or connection to a mail flag. Email and WhatsApp stay disabled.

Local verification: TypeScript passed; 28 frontend tests passed. Protected release publication, deployed read-only browser checks and isolated registration-to-exhibition proof are recorded in the Draft PR handover. No merge authorized.
