# Website performance and clean public URLs

Changes: remove the artificial 4.1-second startup gate; retain the original loader component unmounted. Lazy-load secondary public, admin and participant pages. Coalesce overlapping public CMS reads only (no TTL/auth cache). Remove photo polling intended for testing. Lazy-decode below-fold public images; prioritize the home hero. Original CSS, classes, CMS values, forms and private ERP workflows are retained.

BrowserRouter uses the existing protected Apache SPA fallback; API, ERP, storage, internal-gateway restrictions and private path denials stay in place. Old /#/ public bookmarks upgrade synchronously to clean paths. Private activation/reset/ticket fragments are captured and scrubbed before that upgrade and before React mounts; keys never become server request paths. ERP continues to use its existing hash routes.

Local focused security/routing tests cover legacy bookmarks, unsafe redirects, proof scrubbing, public request coalescing and admin/private non-caching. Existing frontend preservation tests remain required. Main JS decreased from 744,270 to 392,042 bytes before transfer compression (47.3%); separate lazy chunks load only when required. Deployment/browser timings are recorded in the Draft PR and performance evidence.

Server follow-up: verified compression of static JS/CSS/SVG only and immutable caching of content-hashed JS/CSS. Do not cache authenticated API responses, CMS submissions, private downloads or HTML with long-lived rules. Publication requires a fresh paired encrypted backup, unchanged-data/config/security guards, current exact-code CI and preserved previous release. No database migration, mail activation, audience-statistics activation, merge or commercial launch.

Remaining measured work should prioritize CMS image renditions and font delivery if the waterfall justifies them. Do not convert assets or alter CMS originals in place. SSR/pre-rendering can be evaluated before public indexing, but is not part of this targeted correction.
