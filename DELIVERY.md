# Adrio III resident portal · delivery review

## Version 4.8

Deploy the static app and cache 4.8.0 together, including the front stylesheet and guides module. The cover follows the published realistic plan, shows its phase range and restores the current phase when leaving photo mode. Mobile navigation opens the exterior directly. The cover explorer retains the selected phase. The mobile menu uses the existing controls for alerts, appearance and authentication.

Verify the phase dates, photo switch, contextual guides, modal focus and dismissal, the five mobile targets, both themes and the map at 320 px. Run the unit suite, PGlite migrations and mocked Playwright tests. No changes to Supabase, photo storage or personal records. Roll back by redeploying 4.7.0 at `ea0ce3e`.

## Version 4.7

Deploy the static app with cache 4.7.0 and the orbit-photos module. The album, map and exterior share the same public photo index and viewer. Explicit zones override perspective. Facades and garages are the only inferred zones. Unlocated images remain accessible without pins. Both basements share one category. The scene uses approximate landmarks independent of capture dates. Comparison and playback use a single frame per capture day within the selected zone.

Verify marker visibility, collisions, camera reset, mobile and landscape layouts, the lightweight fallback, map round trips, unavailable albums, date navigation and viewer scope. Run unit tests, local PGlite and Playwright with the service mocked. No new Supabase access, migration, asset hosting or persistent photo caching. To roll back, redeploy version 4.6.1 at `22969c0`.

## Version 4.6.1

Deploy static cache 4.6.1. Rear and side presets show estimated bays and terraces adapted from the existing elevations. The section includes slab caps, illustrative rooms, a stair and two garage levels. Only the section renders the interior furnishings. The street and square remain visible in the exterior. Check all six presets plus both garage map links. To roll back, redeploy version 4.6 at `ada3ae9`. No database changes.

## Version 4.6

Deploy cache 4.6.0 with the studio stylesheet and the studio, orbit and mesh modules. The exterior loads the WebGL 2 renderer on demand, with an SVG fallback. Verify rotation, construction playback, simulated lighting, reduced motion, the basement cut and links to both parking maps. The construction sequence is independent of the realistic schedule on the cover.

The street runs across the front only. The double garage gate is at the right end of the ground-floor frontage, as shown on Z00P00. The right side opens onto a pedestrian square. The basement −2 schematic follows Z00PS2. Basement −1, surface finishes, shadows, street furniture, landscaping, pool and interior supports are illustrative. Keep private plans and their renders outside the deployed assets.

Run the unit tests, local PGlite suite and Playwright with mocked Supabase, including the offline WebGL fallback. Redeploy `cfc190a` to restore version 4.5. No Supabase migration, permission change or data rollback is required.

## Version 4.5

Deploy the static site with cache 4.5.0, including the series and camera modules and evolution stylesheet. The album builds chronological series locally from published dates and locations. An explicit zone takes precedence over perspective. The lowest occupied slot represents each day. Two distinct dates are required. The mixed fallback is labelled separately. The residence viewer only includes the selected portal and closes on lock. The timeline shows the published realistic forecast for the capture date.

Camera access is requested on an explicit action over HTTPS or localhost, with video only. Closing, hiding the page and capturing stop the tracks. The guide and grid stay out of the JPEG. A separate submission is required after review. Existing compression and moderation apply. The selected reference is local. Administrators assign public tags through the existing viewer. No new Supabase permissions, migrations, CSP changes or third-party image processing.

Run the unit tests, local PGlite suite and Playwright with the mocked service and synthetic camera. Verify denial, late permission resolution, retakes, hidden-tab cleanup, portal scoping and timeline controls. To revert, redeploy 4.4 at `e51bf71`. No database rollback is needed.

## Version 4.4

Deploy the static site with cache 4.4.0. No Supabase migration, CSP update or new public document is required. Mi vivienda uses the published realistic schedule, public portal photos and matching diary entries and comments. Four approximate residential footprints are available in the floor explorer. Other doors show the selected floor and access core. Garage and storage links show the level only. No private floor plans or resident directory are bundled.

The default profile lives in memory. Hiding or leaving the page or ten minutes of inactivity clears it and closes the personal view. Optional persistence stores only a fixed-size authenticated ciphertext with a fresh 16-byte salt and 12-byte IV in local storage scoped by site path. Web Crypto uses PBKDF2-SHA-256 with 600,000 iterations and AES-256-GCM. The application does not store the passphrase. Lost passphrases cannot be recovered. The locked copy can be deleted without opening it. The profile is separate from network payloads, share links, application caches, downloads and the general explorer’s portal preference. Viewing a photo can request that public image. An unlocked browser or compromised device can expose information.

Run the unit tests, local PGlite migrations and mocked Chromium suite. Check offline reload, incorrect passphrase, hidden tab, deletion, temporary mode, footprint cleanup and both basement links. Roll back by redeploying 4.3 at `8bacff9`. Older versions ignore the local ciphertext and leave it in place.

## Version 4.3

Deploy the static site with cache 4.3.0 and `src/floors.js`. The new explorer view shows seven separable levels. It reuses the map drawings for the ground floor and basement −2 and shows approximate access cores elsewhere. Users can select a portal and open the matching published photos. The selection is local to the browser and can be cleared by pressing the same button again. Motion preferences are respected. No Supabase, public document or CSP changes. To roll back, redeploy 4.2.2 at `ea4cd04`.

## Version 4.2.2

Section views show the two basement levels with separate depth markers and exposed floor edges. The garage detail expands the section and links each level to its map. Planned depths use dashed markers until the corresponding slab appears in the simulation. The calendar retains a single garage phase. Deploy the static assets with cache 4.2.2. No SQL or PDF changes. To roll back, redeploy 4.2.1 at `bc02796`.

## Version 4.2.1

Deploy the three floor diagrams with the static site and cache 4.2.1. The ground floor follows Z00P00 and the two highlighted dwellings follow V2D.01 and V2D.03. Z00PS2 applies only to basement −2. Basement −1 has a section view only. Both levels share the existing parking photo filter. No database changes. To roll back, redeploy 4.2 at `fa1369f`.

## Version 4.2

Deploy the static site with cache 4.2.0 and `src/zones.js`. The blue crane is centered in the courtyard. The aerial photo map connects nine selectable areas to published photos, diary entries, time playback and date comparison. The plans section links to Aelca’s verified Portal 1 second-floor C and Portal 2 penthouse B drawings. Map positions are indicative.

The map works on 008 using existing photo perspectives. To enable administrator assignments and public photo notes, back up both schemas and run [009_photo_zones.sql](migrations/009_photo_zones.sql) once as postgres after 008. Check that `select public.adrio_album_manifest()->>'zones';` returns `true`. The manifest retains version 8. Only authenticated administrators can write via `adrio_set_photo_zone`. Pending photos remain private. To roll back, redeploy 4.1 at `50c6b8b` and keep 009.

## Version 4.1

The cover pairs the existing Realista simulation with a decorative inline Sevilla skyline and a shared phase and playback strip. The mobile bar includes Home, Calendar, Building, Photos and Diary. The central button opens the explorer without changing the current section. Playwright checks mobile targets, the active link, reduced motion and focus and scroll restoration after leaving the explorer.

Deploy the static site together with cache 4.1.0. No changes to Supabase, credentials or CSP. To roll back, redeploy 4.0.1 at `7f702ec`.

## Version 4.0.1

The cover and explorer share a model traced from the V4D.06 and V3D.16 location sketches and the street-corner rendering on [Aelca’s project page](https://www.aelca.es/es/proyectos/adrio-sevilla-iii/). The aerial view labels all three entrances and the courtyard. Heights, structural elements, interior elevations and pool location remain illustrative. No external images or plans are served by the site.

Deploy the static site with `src/site.js` and cache 4.0.1. No changes to Supabase or CSP. To roll back, redeploy 4.0 at `60b8662`.

## Version 4.0

The full-window building explorer creates its SVG scene on first use. Visitors can inspect the published Realista schedule, isolate construction layers, rotate, zoom, pan and select parts of the finished exterior. Closing the explorer preserves the cover's time and angle. The photo viewer uses the matching public album records, with explicit phase assignments taking precedence over the date-based fallback.

Deploy the static site with service worker 4.0.0, including `assets/explorer.css` and `src/explorer.js`. No new backend, CSP, permission or database changes. To roll back, redeploy the 3.9 files at `9273461`.

## Version 3.9

The cover starts with an inline architectural drawing while the published schedule loads. A local copy, failed request or user interaction can reveal the model immediately. The illustration respects reduced motion and adds no minimum wait. The default remains the Madrid date in the Realista schedule.

The exterior preview shows the finished facade from a lower angle. Returning restores the previous date or live tracking and camera angle. The shared scene includes staggered balconies, terracotta panels and a rooftop pool. The [Aelca project page](https://www.aelca.es/es/proyectos/adrio-sevilla-iii/) is the visual reference. The geometry and pool location are illustrative. No promotional images are embedded or loaded at runtime.

Publish the static files and service worker 3.9.0 together. No Supabase migration, secrets or additional network permissions are needed. Redeploy `c02cff7` to restore 3.8.

## Version 3.8

Public search and monthly PDF reports use the loaded public data and the published schedule. The local pdf-lib 1.17.1 module is loaded only during PDF generation. Per-device notifications are opt-in. The portal checks on visible refreshes and reopening, with an optional browser notification and an in-page fallback. There is no remote push subscription or delivery while the site is closed. Existing moderation email is unchanged.

Administrators can preview delivery shifts in both scenarios and review missing photo perspectives. The photo cache uses bounded least-recently-used eviction in memory. Publish the static assets and service worker 3.8.0 together. No Supabase migration, new permissions or credentials are required. Redeploy `0ae69bc` for a frontend-only rollback to 3.7.

## Version 3.7

The annual mosaic, chronological filmstrip and monthly diary share the public album index and its thumbnail cache. Automatic comparison uses tagged perspectives spanning different capture dates. Visitors can override either image. The side-by-side simulation uses the current published Realista plan at the capture date. Monthly summaries group public images, observations, comments and calendar updates. The existing public `adrio_forecasts` RPC supplies revision numbers and publication dates. The diary does not require the administrator history endpoint.

Publish the static site with service worker 3.7.0. No database or Storage changes are required. Redeploy `53f7c21` for a frontend-only rollback to 3.6.

## Version 3.6

The interactive calendar shows a model for each selected scenario, links to monthly photographs and supports full screen and touch zoom. Compare both models at the same date. The time indicator follows the published Realista schedule for visitors. Confirmed milestones remain separate. Dialogs keep their close control visible while scrolling, including in the photo viewer. Read-only dialogs support native light dismissal where available.

Deploy the static site and service worker 3.6.0 together. No Supabase migration, permission change or new endpoint is required. Restore the static files from `0c0628c` to return to 3.5.

## Version 3.5

The cover uses elapsed time in each phase of the published Realista schedule to illustrate concurrent construction. It offers manual playback, a date slider, a link to the selected month's photos, rotation, selectable parts and theme-dependent lighting. The illustration has no effect on confirmed milestones. No new dependencies, permissions, Supabase calls or migrations are required.

Deploy the static site with its 3.5.0 service worker. Restore 5de80f8 for a frontend-only rollback.

## Version 3.4.1

The illustrated cover follows the published Realista schedule using the Madrid date. During overlaps it shows the latest active stage. It updates with the existing refresh cycle and on tab return. The photo carousel remains available on demand. No Supabase changes are required. Redeploy 34969eb to revert the interface.

## Version 3.4

The cover opens on the latest public photo, with a manual carousel, the album timeline and an interactive seven-stage architectural sketch. The sketch is illustrative and independent of confirmed progress. The two delivery forecasts open their respective calendar scenarios. News and the per-browser visit summary are available from the diary. Motion respects the device setting.

Deploy the static site together with its updated service worker. No changes to Supabase are required. To roll back, redeploy 0445b78.

## Version 3.3

The admin panel separates schedule editing, photography, diary and history. Edits and restores persist locally. Publication requires a reviewed snapshot and an explicit confirmation. The server still enforces the base revision. A single transaction now stores a diary entry and its new photograph. Previewing a pending photo does not expose it to visitors. Email notifications carry only a review link. The three pending slots and three published slots per day remain separate.

After a database and legacy object backup, run migration 008 once after 007. Verify that `select public.adrio_album_manifest()->>'version';` returns 8. The TOTP setup is opt-in. Verified factors require aal2 on the server. Keep the 3.3 login flow available after enrollment. The 3.2 UI at a554c4f can serve as a temporary public reader, but is unsuitable for MFA and controlled publishing.

The monthly summaries, optional small JPEG previews, storage report and TAR export keep the current database and Storage layout. The TAR contains published content and schedule history. Operational database backups must still include private moderation tables, Auth and the historical bucket. The PR validation workflow runs Node tests, the eight migrations locally and mocked Chromium. No production SQL or authentication was used for testing.

## Version 3.2

The cover lists public updates and keeps the visit timestamp in browser storage. The album viewer includes touch zoom, swipe, keyboard navigation, sharing, a comparison slider and chronological playback with date, speed and perspective filters. The viewer loads only the selected photograph or pair from the published album. Pending uploads stay private.

Migration 007 is only required for perspective labels. Back up the database, apply 007 once after 006 and reload. The extended public index preserves the visibility rules from 006. Only the authenticated administrator can change a perspective, with a matching photo version. The V3.2 frontend also supports 006. For rollback, restore the web files from `2ec1843` and keep 007.

Local validation covers 16 Node tests, migrations 001–007 in PGlite and Playwright in Chromium with mocked Supabase, including touch gestures, shared links, comparison, playback and tagging.

## Version 3.1

The calendar defaults to quarters on small screens and months on desktop. It also offers a year scale, a phase list, bottom navigation on mobile and finish-date differences between scenarios. Photos before the project remain accessible outside the chart range. New diary attachments use the observation date through migration 005.

After a backup, apply migration 006 once after 005. The photo index now returns publication timestamps and optional fixed phase IDs. Only the authenticated administrator can set or clear a phase through `adrio_set_photo_phase`. The update checks the photo version before changing a reused slot. Earlier photos keep a null publication timestamp. The frontend works with 005 while 006 is pending. To roll back the frontend, restore the web files from `b9748c2` and retain 006.

Verified with Node tests, PGlite migrations 001–006 and mocked Playwright in Chromium. Production SQL remains a separate operator step.

## Photo moderation

Migration 004 sends visitor uploads to a private queue of up to three pending photos in total across all dates. Pending uploads leave published slots available for the administrator. The moderation panel previews, approves and rejects entries. The administrator can publish directly and remove published photos. Removing a legacy album photo preserves its diary attachment and Storage object.

Back up the database and the legacy Storage bucket, apply 004 after 003, then publish the matching frontend. Keep 004 and the pending queue if rolling back the frontend. The prior frontend cannot show pending confirmations or moderation controls. The moderation release was tested with local PGlite and Playwright mocks.

## Historical review of the original portal rollout

The findings, tests and rollback instructions below describe the original rollout from dc6def9. Use the README for current operations.

### Findings from production

The original SDK received a URL ending in /rest/v1/ and generated /rest/v1/rest/v1/schedule. The earlier browser investigation reproduced HTTP 404 on that request and HTTP 200 at the corrected endpoint with the same key. During this iteration the deployed HTML and configuration matched dc6def9 byte for byte. The public schedule returned revision 0, and /auth/v1/settings reported the Email provider enabled and signups disabled. The current hosted authorization RPC returned HTTP 404, PGRST202. It was absent from the exposed API at verification time. Authenticated publication cannot be verified until the project owner checks the migration and schema cache.

The specific browser cache that produced the reported configuration warning was unavailable. Cached assets from different releases are a possible cause. This version handles the exact REST and Auth base suffixes, validates the public key and rejects unrelated paths. It versions the config request, excludes config from offline caches, and shows the normalization diagnostic only in verified administration. The attachment contained the brief; the previous desktop and mobile captures provided the visual baseline.

## Product and implementation

- The public overview pairs an original sectional illustration with both delivery forecasts, their remaining time, changes from baseline and prior publication, documented milestones and observed activity. The illustration shows four residential levels and two underground levels and is labelled schematic.
- Each Gantt year has one colour across headers, bands, bar segments and legend. Madrid's current date, keyboard-accessible details, mobile phase list, aligned comparisons, and baseline references share the existing month-based engine. Seven distinct phase icons and state labels make progress understandable without colour. Major milestones include structure, envelope and delivery.
- Actual activity comes from dated observations and confirmed milestones. Expected milestones are computed from the chosen scenario. Multiple phases can be active. A historical date correction previews its effect across both scenarios and keeps other locked phases fixed. The application uses counts and month-level completion dates.
- The diary supports preview, publish, edit, confirmed withdrawal, phase filtering, stable entry links, and an expanded or paired photo view. Draft entry data stays in the browser form until publication. Signed-in users need server authorization to manage entries. JPEG, PNG and WebP inputs are validated and re-encoded. Only published references make photos publicly readable. Unacknowledged uploads may leave a private orphan; the guide explains cleanup.
- The public evolution chart and accessible revision list receive only delivery offsets, publication times, revision numbers and optional administrator explanations. Legacy snapshots use the original phase offsets and overlaps. With fewer than two publications the portal explains when comparisons become available.
- The manifest, local icons and share graphic require no external asset service. The service worker caches a fixed list of app files. The last validated public plan is separate from private pending edits. A fresh offline visitor without a saved publication sees the initial calendar as an estimate.

## Verification

| Environment | Evidence |
|---|---|
| Node unit and mocked synchronization tests | Ten tests passed. They cover corrected config paths, invalid keys, year-boundary segments, Madrid dates, scenario stability, delay propagation, historical corrections, locked milestones, recovery, queued writes and cached publication status. |
| Local PostgreSQL integration | Both migrations executed against the supplied original SQL and representative Supabase roles and Storage tables. Existing revisions survived. Anonymous and non-admin writes failed. The admin could publish and restore. Unpublished photos were invisible to visitors; linking and unlinking a diary publication changed visibility. Storage restrictions remained effective alongside a broader permissive policy. Public forecast summaries returned only the intended columns. |
| Browser with mocked Supabase | Headless Brave passed the public, non-admin and admin flows, mouse and emulated touch editing, manual dates, revision restore, diary preview/create/edit/remove, image signature rejection, conversion, upload and retrieval. Reload preserved published entries. A second browser context loaded the public plan, reloaded offline via the service worker and switched scenarios. Checked the shell cache contents and uncaught page errors. |
| Visual review | Captured 1440×900, 1280×800, 390×844 and 320×568 in light and dark modes. Checked page width at all four sizes and reviewed overview, Gantt, comparison, phase list, diary, administration, cached and fallback states. Corrected the preview server's SVG MIME type, compacted the narrow header, and separated the HOY flag from the year headings. Screenshots of diary editing use test data. |
| Live service | Public deployment, schedule read, Auth settings and RPC availability were checked. Hosted password login, Storage uploads, database migration and publication were not performed. Native WhatsApp, Safari and real phone hardware were not tested. |

## Activation and rollback

The Spanish README includes dashboard steps, testing instructions, storage limits and backup procedures. Check the existing schema, back it up, apply pending migration 001 followed by 002, verify the private adrio-diary bucket and run the admin checks in staging. Release the frontend to the existing Pages branch after those checks. Reverting the frontend to dc6def9 preserves diary rows, images and schedule history. The JSON planning export covers schedules; database and Storage backups are needed for the complete diary.
