# Taskora Cook ledger

Started: 2026-11-26 13:01 UTC. Time cap: 90 minutes.
Bar: 9/10 per dimension defined in the brief. Calibration offset: none.
Current result: Brilliant pass, Round 17. Completed locally.

## Decisions

- The two existing photos and the current app anchor an original, locally hosted redesign.
- The working directory has no Git root of its own. The parent workspace is outside this app and its instructions prohibit committing project source there.

## User feedback

Pending first preview.

## Round 1

Time: 13:01–13:10 UTC. Usage: not readable.
Focus: trade discovery, storefront and shared inbox design across desktop and phone.

- Photo-led customer directory, split storefront, channel selector and composer.
- Two-pane trader workspace and a dedicated conversation view on phones.
- Nine fixed-viewport screenshots and a passing browser walkthrough with a local AI fixture.

Stills: `cook/stills/r01/`. Comparisons: `cook/compare/r01/`.
Independent critic medians were below 9 on every shot. The lowest ranged from 7.5 on mobile conversation fit to 8.2 on customer history layout. Contact CTA contrast, heading focus rings, mobile navigation labels, and compact filters were the strongest shared findings.

Measured: Round 1 screenshots in 23–199 ms. Round 1 had no horizontal overflow in any of the nine shots. Full-frame HSV measurements recorded with the comparisons.

## Round 2

Time: 13:10–13:15 UTC. Usage: not readable.
Focus: explicit navigation, visible contact action, clearer type and cleaner list-detail alignment.

- Restored mobile text labels, gave the storefront button contrasting fill, improved field outlines and normalised heading tracking.
- Kept the business filter to one row, gave enquiry items chevrons, and grouped thread metadata.
- Corrected the AI fixture to follow the selected trade. Updated the harness to use pointer input for the captures.

Stills: `cook/stills/r02/`. Comparisons: `cook/compare/r02/`.

Independent critic medians, eyeballed, layout / color / type / fit / affordance.

| Shot | Layout | Color | Type | Fit | Affordance |
| --- | ---: | ---: | ---: | ---: | ---: |
| S01 | 9.15 | 9.25 | 8.90 | 9.00 | 8.80 |
| S02 | 9.10 | 9.25 | 8.95 | 9.00 | 9.10 |
| S03 | 8.65 | 9.05 | 8.95 | 8.70 | 8.85 |
| S04 | 9.05 | 9.10 | 9.00 | 8.90 | 8.70 |
| S05 | 8.90 | 9.05 | 8.95 | 8.80 | 8.85 |
| S06 | 9.10 | 9.20 | 8.95 | 8.90 | 8.70 |
| S07 | 8.55 | 9.05 | 8.80 | 8.55 | 8.60 |
| S08 | 8.25 | 9.20 | 9.00 | 8.15 | 7.95 |
| S09 | 8.60 | 9.05 | 9.00 | 8.65 | 8.10 |

Measured: walkthrough passed across both roles and three channels. No overflow at 320, 390, 575, 700, 768, 1024 and 1440 px on tested screens. Input boundary contrast against white 3.15:1. Main text against the canvas 13.95:1. Storefront CTA text 9.47:1.

Next focus: keep mobile replies in view, shorten the mobile queue header and distinguish customer status labels.

## Round 3

Time: 13:15–13:19 UTC. Usage: not readable.
Focus: small-screen inbox and conversation, with the send action in view.

- Kept the reply composer visible with separately scrollable messages and retained scroll position through workspace refreshes.
- Compacted inbox filters, clarified who should reply in the customer view, and grouped the AI review findings.
- Project tests and browser walkthrough passed, including the send action at 390 × 844.

Stills: `cook/stills/r03/`. Comparisons: `cook/compare/r03/`.
Independent critique found remaining mobile spacing, contact capture framing and status-color issues. One critic’s overall scores reached 9 across all dimensions. The other scored mobile conversation fit at 8.6 and the desktop contact framing at 8.8.

## Round 4

Time: 13:19–13:25 UTC. Usage: not readable.
Focus: small-phone fit, status visual hierarchy and supplementary empty-state and mobile-form captures.

- Added conversation header clearance, tightened spacing on phones, and shortened the mobile All filter label.
- Aligned amber status badges with the role that needs to respond.
- Added a mobile contact-form shot and an empty trader inbox shot.
- Fixed the reply action layout at 320 × 568. The browser walkthrough also verified scroll-to-latest after sending several replies.

Stills: `cook/stills/r04/`. Comparisons: `cook/compare/r04/`.
Both independent critics identified the empty inbox as the remaining usability issue. One scored it 8.8 overall, and the other scored its action hierarchy 8.5. Both scored the other shots at or above the overall bar. Contact screenshots show preceding page content where browser scroll reaches the end of the page. All pictured forms and primary actions remain visible.

## Round 5

Time: 13:25–13:27 UTC. Usage: not readable.
Focus: empty inbox and customer history.

- Gave each empty view a single next action and moved focus to the selected row after loading samples.
- Tested the customer empty state, the trader sample action, and both populated workflows.

Stills: `cook/stills/r05/`. Comparisons: `cook/compare/r05/`.
The two critics rated empty-inbox affordance 9.0 and 9.2. Both raised the empty composer’s enabled appearance as a smaller affordance issue.

## Round 6

Time: 13:27–13:29 UTC. Usage: not readable.
Focus: clear enabled and disabled reply states.

- Reply sends are enabled for a typed or inserted draft containing non-whitespace characters. The browser verified blank, whitespace, inserted, and post-send states.
- All 11 existing tests and the browser walkthrough passed. The walkthrough used a local AI fixture and covered all three channels, both roles, search and status filters, sample loading, advance-day and activity, resolve/reopen, and desktop/mobile conversations.
- The 320 × 568 phone check passed with both composer actions in view. No horizontal overflow in the 11 captured states or additional test widths.

Stills: `cook/stills/r06/`. Comparisons: `cook/compare/r06/`.
Independent critic medians, eyeballed:

| Shot | Layout | Color | Type | Fit | Affordance |
| --- | ---: | ---: | ---: | ---: | ---: |
| S04 | 9.25 | 9.25 | 9.25 | 9.20 | 9.20 |
| S08 | 9.10 | 9.20 | 9.20 | 9.05 | 9.15 |
| S09 | 9.25 | 9.25 | 9.20 | 9.20 | 9.15 |

Best so far: Round 6. The local app is running at http://127.0.0.1:4317/.
Review gallery: http://127.0.0.1:4387/session/a906c5b3186f6d8e
Gate: stills sent for approval. Approval pending.

## Awwwards direction

Started about 14:33 UTC. “ok use it as refrence and cook again”.
Awwwards MCP supplied site listings and editorial stills. Its live-capture command reported missing optional Playwright. The full-size Awwwards stills were saved locally and studied. The app’s existing Chrome harness covers the running implementation. This pass uses charcoal and amber with the existing Taskora photographs. Round 6 remains available as the direct comparison baseline.

### Round 7

Time: November 26, about 14:35–14:42 UTC. Usage: not readable.
Customer screens gained full-photo trade cards and storefronts. The trader workspace gained a dark business rail, connected status filters, and a light queue and reader. Twelve captures and the complete Chrome walkthrough passed. Two independent critics highlighted competing selection colors, mobile thread scroll, customer history scanability, and the empty-state button hierarchy.

Stills: `cook/stills/r07/`. Comparisons to round 6 and four Awwwards reference pairs: `cook/compare/r07/`.

### Round 8

Time: November 26, about 14:43–14:47 UTC. Usage: not readable.
Reserved strong amber for actions, aligned AI assessment labels, added legible channel markers, improved the photo crop, and kept the mobile reply composer visible with one scrolling transcript. Reframed the desktop contact capture to show the complete enquiry area at 1440 × 660.

Stills: `cook/stills/r08/`. Comparisons: `cook/compare/r08/`.
The two independent critics cleared every shot except S08 (thread top spacing) and S09 (partially clipped final status). All browser flows passed, with the mobile conversation document now measuring 844 px at an 844 px viewport.

### Round 9

Time: November 27, about 00:23–00:25 UTC after the user asked to complete the work.
Tightened customer history rows so all six sample enquiry statuses are visible, improved mobile thread spacing and the back label, and adjusted the roofing photo crop. The two fresh critics rated both corrected shots at least 9 in every dimension. Their median layout / legibility / type / fit / affordance scores were 9.25 / 9.35 / 9.25 / 9.40 / 9.15 for S08 and 9.35 / 9.35 / 9.30 / 9.30 / 9.30 for S09.

Measured: all 11 unit tests passed. The full Chrome walkthrough passed for both roles and all three channels. It verified the reply composer and a single scroll area at 320 × 568, breathing room on the short mobile conversation, and visibility of the last customer history status. AI used a local fixture.

Stills: `cook/stills/r09/`. Comparisons: `cook/compare/r09/`.
Completed locally at the user’s direction. Updated the existing Lavish gallery with thirteen screenshots, comparisons to round 6, and the four Awwwards reference studies.

## Brilliant alternative

User direction: “here is my new reference take it : https://inspomcp.dev/sites/brilliant-org”, followed by a 95% similarity target. Local reference files include the archived landing, split hero and courses views. Use Round 9 as the Taskora baseline. The title, UI content, trade photography and category artwork are original Taskora assets or layouts.

### Round 10

Time: about 00:35–00:40 UTC. Round 10 established a large centered serif, light rounded panels and mint palette. All 11 tests and the 13-screen browser walkthrough passed. The two visual critics found the strongest gaps in hero scale and density, action saturation, media proportion, and joined rather than independently grouped inbox surfaces.

### Round 11

Time: about 00:41–00:44 UTC. Enlarged the heading and added original graphic guides, introduced the browse action, strengthened green, widened the storefront’s inset image, and separated desktop workspace controls, list and reader. The browser walkthrough passed, including the desktop browse link and the 360px and 320px phone checks. Independent overall scores on the reference trait pairs were 89–90 on the landing, 92–93 on the storefront, and 83–85 on the inbox. The clearest next gaps were hero breathing room, lighter storefront typography and distinct service cards, and a quieter inbox tray hierarchy.

### Round 12

Time: around 00:44–00:46 UTC. Introduced a white landing canvas and two clear entry actions, matched the narrower-over-wider serif silhouette, refined the rounded media and service-card treatment, and rebalanced the desktop workspace into a flatter rail, a padded neutral queue tray and a separate reader. Complete browser checks passed. The storefront scored 95–96 in the two visual reviews. Landing and workspace estimates varied from 92 to 95.

### Round 13

Time: around 00:46–00:48 UTC. Captured the main reference comparisons at the archive’s actual 1440 × 900 viewport. Improved title and action scale and the desktop inbox’s small-label readability. The browser walkthrough passed. Independent visual language estimates were 91.25 and 94.67 overall.

### Round 14

Time: around 00:49 UTC. Enlarged the pill controls, gave the storefront media shell rounder contours, and deepened queue-card edges. Both reviewers identified dark green marketing buttons as the strongest remaining departure, with overall ratings of 93 and 94. All 13 browser captures passed.

### Round 15

Brightened the green primary actions. Measured minimum label contrast at 6.23:1. The two independent visual reviews averaged 94.7 and 88.3, with the biggest difference on the three-column inbox.

### Round 16

Moved desktop business filters and status counts above one horizontal tray of raised enquiry cards. The selected conversation sits below the tray. The phone inbox and conversation remain separate views. All 11 unit tests passed.

### Round 17

Widened the desktop cards and added a link back to the queue. Selecting a card brings the conversation and reply field into view. Two fresh reviewers scored the landing, storefront, and inbox comparisons at 94 / 97 / 94 and 96 / 96 / 94, for overall estimates of 95.0 and 95.3 on shared visual styling.

All 11 unit tests passed. The Chrome walkthrough covered both roles, all three enquiry channels, the desktop queue and reply actions, and phone layouts down to 320 px wide. AI review used a local fixture. The gallery includes all 14 captures and three Brilliant comparisons. Stills are in `cook/stills/r17/` and comparisons are in `cook/compare/r17/`.
