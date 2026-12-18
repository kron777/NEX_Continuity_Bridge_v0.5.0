# Continuation protocol audit · v0.6.16

**18 December 2026.** Interface alert inspection now reads bounded visible text nodes and excludes recognised message/editable/hidden subtrees before text access. One shared result feeds readiness, reply observation and post-send confirmation. A visible warning beside excluded content still blocks; unknown or oversized structure cannot authorize sending. Independent review corrected section-based message exclusion and eligible-alert counting, then passed 20 guard probes with no aggregate/private text reads.

The existing popup/background/page command fields, worker persistence, one-use authorization, duplicate history, timing, draft checks, Stop and uncertain-send handling are unchanged. The core version, manifest, popup header and injection identity agree on 0.6.16. The exact 994-character standing prompt and permissions remain unchanged. A prior terminal length/limit/error pause remains saved even after its trigger disappears. Only an explicit Start passing fresh checks can establish a new monitor; the code does not auto-clear the saved HOLD.

All 478 release tests and 30 targeted boundary tests pass. The prior source fails 25 of the same targeted expectations; those failures are simulated source/contract evidence. No live cause or installed recovery is claimed. The existing installed-check owner and draft PR hold remain, and document displays must stay closed. See [current verification](VERIFICATION.md). The complete prior audit is retained below as history.

---

# Continuation protocol audit

**Audit date:** 17 December 2026. **Scope:** popup, shared core, background worker, page script, and their continuation messages. The v0.6.7 source was audited before the v0.6.8 detector correction; the v0.6.8 patch was compared with that preserved package. The subsequent v0.6.9 changes add bounded optional-control recognition and explicit startup failure reasons, as recorded below. This audit contains no conversation bodies.

## Finding

The audited messages agree on their field names, identities and state transitions. No popup-to-page command mismatch was found. The reported **Latest reply controls do not match** condition is produced by the page's reply-toolbar classifier before a draft or send reservation. It is distinct from an unavailable Send control or an uncertain submission.

The earlier mismatch screenshot did not display the version. The subsequent 22:31 SAST screenshot establishes matching popup/page code **0.6.8**, a valid latest five-action toolbar, and no active monitor. An older visible row has an extra control after Share. That supports investigating placement; it does not establish the extra control's accessible name or the exact earlier failed baseline.

## Current v0.6.15 focus and document-return review

The shared core, manifest, popup header and injection guard identify **0.6.15**. The trace finds no popup/background/page message mismatch. The v0.6.14 control-focus hold occurs before reply reservation, while the worker retains the original expired deadline. A restored document link or plain conversation wrapper can therefore leave the monitor armed and due without ever reaching preparation.

The page now distinguishes positively passive conversation surfaces, known saved-file/Page links, and the exact trusted opener witnessed through a preview or tab return. Scope binds the single main, connected composer, node, route and arm. Unknown widgets, editing ancestry, unrelated forms, sidebars, menus, expanded controls and open native/ARIA dialogs remain blocked. Genuine dialogs are checked independently of message ancestry. Native-ID mode records dialog transitions before the local-toolbar observer return. No synthetic reply identity, new arm, send retry, close click or permission message is added.

A coalesced focusout observation runs after activeElement settles. It wakes only the existing readiness/settlement/due-time path; it does not reset the 120-second deadline or make focus a completion receipt. Native `open` changes are observed. Disarm clears the pending timer and opener record. Unrelated trusted activation and route/editor/opener replacement cannot transfer the return exception. Escape and literal pagehide retain their existing terminal behaviour.

The existing `inspect` reply adds `focusSummary: {kind, tag, role, scope}` using fixed allowed categories. The popup reads those same fields, rejects unrecognised metadata, handles an absent summary from old page code and retains its version-mismatch diagnostic. No raw labels, hrefs, document names, values or reply text enter this diagnostic. A popup headline remains the last sampled state; Check input is the fresh inspection.

Background logic is byte-identical to v0.6.14. Core changes only version and focus label; the exact 994-character standing-approval prompt, polling, judge logic, reservation history, single-use authorization and uncertainty handling are unchanged. Manifest permissions and script order are unchanged. Every actual insertion/send still passes existing draft, attachment, composition, quiet-period, completed-reply and exact binding checks.

The complete release suite passes **447/447**. All **35 new integrated focus cases** pass; the same fixtures on unchanged v0.6.14 produce **19 passes and 16 failures**. Four popup diagnostic cases pass. The independent audit reproduces three baseline recovery stalls, verifies all three resume, and confirms four active-control/modal guards after candidate corrections. See [verification and limits](VERIFICATION.md) and [independent receipts](verification/v0.6.15-focus-review/focus_protocol_audit.json). The actual scripts execute with simulated browser UI/transport; exact installed DOM and sustained v0.6.15 operation remain unverified because the live chat is held by another Browser session.

## Historical v0.6.14 streaming and connection review

The shared core, manifest, popup header and injection guard identify **0.6.14**. The page adds a coalesced 250-millisecond presentation timer and ResizeObserver. Each delayed follow rechecks its original arm and the current route, draft, attachment, focus, visibility, composition, dialog and Stop guards. It observes only positively identified conversation ancestors and preserves the same-main/same-composer presentation chain across toolbar removal. It does not infer a completed reply, authorize a token or alter the 120-second deadline. Following may wake the existing completion observer and due-time recovery. Disarm clears the follow timer, size observer and cached presentation binding.

The worker's loading recovery now distinguishes missing committed URL metadata from a known different URL. Only an absent/empty committed URL while loading, with no conflicting known pending destination, may wait for the existing completion proof. The exact original route, document, arm, page version and armed monitor must still match before `resume-check`. Existing sender/event-path checks, known-route changes, single-use token persistence, uncertain-send handling and Stop are unchanged. No new message type, field, permission, retry of an attempted Send or synthetic identity is introduced.

The final scripts pass **407/407** offline cases, including **32/32** new streaming/connection cases. The identical new fixtures fail **15/32** against unchanged v0.6.13. Independent review verified outer/root scrolling, detached-toolbar presentation continuity and ResizeObserver cleanup. Popup JavaScript and CSS, manifest permissions/loading order, the exact 994-character standing-approval prompt and core decision rules apart from the version are unchanged. The latest screenshot does not show the installed version or prove which browser event caused the route-change hold. Installed v0.6.14 behaviour remains unverified; see [the current verification and resume evidence](VERIFICATION.md).

## Historical v0.6.13 scrolling review

The shared core, manifest, popup header and injection guard identify **0.6.13**. The new scroll path uses the same main conversation and already-bound reply controls as the toolbar-only detector; it no longer requires message IDs that this supported mode lacks. Only geometry and empty/nonempty composer state are inspected. No transcript, raw reply text or new permission message is added.

The whole scroll helper is presentation-only: its failure cannot skip reply observation or overwrite a verified send receipt. It adds no command, reservation, timer, identity, retry or completion inference. Existing focus, quiet period, route, modal and Stop guards remain; it also preserves unsent drafts and excludes sidebars. The 120-second due time, one-use authorization, exact prepared reply, generation receipt and stored duplicate history are unchanged. Background and popup JavaScript, popup CSS, manifest permissions/loading order and the 994-character prompt are byte-identical to v0.6.12.

The actual scripts pass **374/374** offline cases, including **9/9** focused scroll cases with three successive continuations and both inner and enclosing-main scrollpanes. The previous v0.6.12 scripts fail four of the original eight focused cases. These geometry/transport simulations are not installed Brave verification. A separate read-only source review found no blocking issue. See [the current evidence and next action](VERIFICATION.md) and [test report](verification/offline-tests.tap).

## Retained v0.6.11 standing-approval review

The shared core, manifest, popup header and injection guard identify **0.6.11**. The changed automatic instruction carries Jon's explicit standing approval for NEX and extension implementation, tests, fixes, installation, integration, commits, pushes, merges, deployment and publication to existing destinations at their current visibility. It removes the old blanket denial of new approval and instructs the receiving conversation not to request routine approval again. The [prompt policy](PROMPT_POLICY.md) records the supersession of older generic no-write language, the exact prompt and the separate handling of specific holds, owner claims and evidence requirements.

The prompt is **994 characters**, within the existing 1,000-character page limit. Preview, clipboard copying and background filling use the same shared function. No reply-body parser or additional extension state is introduced. The checkpoint retains the next useful focus, while prompt refinement earns no NEX scientific credit.

Background and popup JavaScript are byte-identical to v0.6.10. Content changes only its injection guard; shared-core decisions outside the prompt and version are unchanged. Browser permissions, load order, manual JSON, the 120-second interval, exact-message binding, reservations, one-use send authorization, receipts, Stop and recovery remain intact. Those transport checks do not interpret or grant project-development approval. The release gate also rejects stale v0.6.10 page code.

The executed suite passes **363/363**, including **176/176 integrated content/background cases** and **62/62 state cases**, with the revised prompt in place. The existing prompt contract assertion now checks standing approval and its actual scope instead of enforcing the superseded denial. These are offline compatibility and contract results, not evidence of improved model behaviour or installed-browser operation. See [the preserved v0.6.11 report](verification/v0.6.11-offline-tests.tap) and [verification record](VERIFICATION.md).

## Retained v0.6.10 prompt review

Version 0.6.10 introduced checkpoint-relative continuation and per-cycle prompt assessment. Its **362/362** passing [test report](verification/v0.6.10-offline-tests.tap) is preserved. Its blanket no-new-permission wording is superseded by Jon's subsequent standing approval recorded in v0.6.11. The delta-based work and anti-duplication guidance are retained.

## Retained v0.6.9 review

- The shared core, manifest, popup header and injection guard all identify **0.6.9**. Permissions, loading order, continuation prompt and 120-second interval are unchanged.
- The valid latest five-action row already passes v0.6.8. Check input observes controls; it does not arm the monitor. An open popup can take page focus without preventing baseline creation; actual automatic sending still requires the selected chat's focus.
- v0.6.8 assumed Share was penultimate in both layout validation and matching. v0.6.9 finds unique positive Copy/Share/More identities within one coherent group and permits opaque optional controls only between Share and More. It does not assign a meaning to those controls or click them.
- Matching positions change only how a completed reply is recognised. The worker still receives the original arm/document/route and cycle fingerprint, then uses the existing durable reservation and one-use authorization. No new baseline, arm, reply key or retry is manufactured to escape a mismatch.
- Frozen sending binds the actual displaced Share and optional artwork as well as the exact nodes, parents, order/count, group and composer. Post-authorization changes reject the send and retain the consumed key.
- Unknown primary metadata cannot hide recognised duplicate/conflicting action evidence inside an optional slot. Known conflicts are evaluated first; unresolved primary-plus-known-action evidence remains ambiguous and blocked. An unclassified auxiliary title alone does not overrule an identified primary action.
- Failed-baseline worker replies now include a safe, allowlisted `reason`. `toolbar-unmatched` and `composer-missing` have explicit guidance; arbitrary unknown reason strings are not reflected into the error or activity history. This diagnostic return occurs before creating a monitor. Reservation, authorization, receipt, Stop and recovery code is unchanged.
- Check input's additive summary includes an optional-control count and identified/legacy anchor mode. It exports only categorical actions, counts and flags. Opaque slots are shown as optional; raw labels, SVG data, reply bodies and drafts remain absent.

The v0.6.9 full suite passed **361/361**, including **60/60 state cases** and **176/176 integrated content/background cases**. Tests verified valid-five startup and optional-control transitions, unknown-reason redaction, stale-v0.6.8 refusal and all existing token/Stop/uncertainty boundaries. See [VERIFICATION.md](VERIFICATION.md) and the [preserved v0.6.9 report](verification/v0.6.9-offline-tests.tap). Installed v0.6.9 repeated sending was not independently verified.

## Contracts checked

| Stage | Contract and checks |
| --- | --- |
| Configuration | The popup passes an explicit `autoSend` boolean. Shared configuration forces `autoFill` when automatic sending is selected. Direction and Result affect the manual prompt only. |
| Baseline | The worker creates a fresh `arm` and sends `path`, `arm` and `autoSend`. The page returns `key`, `doc` and `version`. The worker requires the current page-code version and a valid key; automatic mode rejects observation-only baselines. |
| Watch | The worker sends `path`, `arm`, `doc`, `autoSend` and `nextDue`. The page accepts only its current document, staged arm and route. |
| Sample | The page sends `path`, `arm`, `doc`, `kind`, `reason`, `key` and `done`. The worker validates extension sender, frame 0, selected tab, arm, document and route. A reservation requires a completed reply and a valid hashed key. |
| Reservation | The worker records the consumed key and pending token before returning a fill instruction. The page matches its key and arm, then verifies the same reply and empty composer before insertion. |
| Send authorization | The page returns `path`, `arm`, `doc` and `token`. The worker requires the token in both session and durable pending state, automatic mode and no prior attempt. It persists `attempted=true` before granting one-use permission. |
| Send receipt | The page reports the same arm, document and token with an allowlisted result. A send is credited only after authorization and observed response start. Uncertain results retain the pending evidence and pause. |
| Loading recovery | `identity` proves version, route, document, arm and armed state. `resume-check` retains those identities and the original deadline. It cannot adopt another document or create a new monitor. |
| Stop | Stop removes the active monitor and disarms the matching page. Unresolved action evidence remains. Stale callbacks and recovery timers cannot affect a new arm. |

The implementation of these contracts is in `popup.js` (`cfg`, `refresh`, arm action), `background.js` (`handle`, `identityReason`, `verifySameDocument`), `content.js` (`probe`, `prepareDraft`, `sendPrepared`, message listener), and `core.js` (`config`, `judge`, `targetPath`).

## Reported stall

In v0.6.7, `latestSnapshot` and `rowEnd` compare the latest discovered toolbar's raw SVG edge signature with the template captured when the monitor was armed. A mismatch sets `toolbar-unmatched`. When no completed marker can be returned, `probe` sends `tracking` with that reason. The worker records a temporary hold, preserves the overdue opportunity, and grants no fill instruction. The popup displays the same allowlisted reason.

That path explains why the composer remains empty even after the countdown expires. It does not establish whether the mismatch came from a changed icon state, a different action arrangement, or a different discovered row; the detector regression and structural inspection supply that evidence separately.

## Guards retained

- The original arm, document, route, observed generation, reply identity and consumed-key history remain authoritative. The correction must not silently restart monitoring to recover a classifier mismatch.
- A newly completed reply still requires the applicable completion evidence, ordering and settling checks. A temporary visibility, focus, typing or dialog hold is not evidence of a completed reply.
- Preparing a continuation and sending it remain separate operations. The prepared draft must match exactly, with the same composer and reserved reply, followed by current Send-control verification and one-use authorization.
- A running response is allowed to finish. Stop, route changes, warnings and uncertain sends retain their existing handling. The interval remains 120 seconds; a ready overdue opportunity may recover without another full interval.
- The extension reads interface controls and bounded interface warnings, not the assistant reply body, to make these decisions. Governance words in a reply do not cause an extension HOLD. The current standing Phase 0 development approval is carried by the fixed continuation prompt and applied by the receiving conversation; interface holds are not approval decisions.

Local toolbar-mode baseline IDs include the arm UUID. A deliberate manual restart therefore creates a new first-continuation opportunity. The consumed-key guarantee must not be described as durable recognition of the same visual reply across a new arm; automatic recovery must preserve the existing arm.

## Evidence and limits

The protocol audit ran `node --test tests/automatic-state.test.cjs` against the v0.6.7 baseline: **54 passed, 0 failed**. These tests include stale page versions, deadlines, temporary holds, sender and token rejection, one-use authorization, duplicate receipts, Stop, storage failure, uncertain outcomes and same-document recovery.

The audited runtime hashes were:

| File | SHA-256 |
| --- | --- |
| `background.js` | `4d4193ccac9e7e3ab9b8b6acb53c6d45605b1ae9c18e66d21aade7ab525486a8` |
| `content.js` | `f2fec4c7100f4b731e02bf5093318fa05a7443c12a7fccdc87d62b6c5d7e8227` |
| `core.js` | `21d9f9e4304900ced861a8dc4e9ede33f1d713dfef43c0cf952542cafb256c81` |

## Final v0.6.8 review

Direct comparison with the preserved v0.6.7 ZIP confirmed:

- `background.js` is byte-identical. Reservation, persistence, authorization, receipt, deadline, identity, recovery and Stop handling did not change.
- The only shared-core change is the version. The manifest, core, popup header and page injection guard all identify **0.6.8**. Permissions and script-loading order did not change.
- The detector uses action-family recognition across different completed replies while retaining the original cycle and one-use key. There is no new automatic re-arm, baseline reset or identity substitution to escape a mismatch.
- Final sending still binds the exact reserved reply controls, their signature and composer. The patch additionally checks the reserved toolbar group and its parent; semantic matching between replies does not replace those final checks.
- The `inspect` response adds `toolbar: {baseline, latest, comparison}`. Each available toolbar summary contains `count`, allowlisted `actions`, `grouped` and `valid`. The popup consumes the same fields and comparison categories, tolerates an absent diagnostic from older page code, and explicitly shows a popup/page version mismatch. No raw action labels, SVG shapes, conversation bodies or draft text are included in that diagnostic.

Two targeted release tests passed on the completed v0.6.8 runtime: **version parity across the package** and **rejection of stale v0.6.7 page code**. The main verification record contains the detector regressions and complete release-suite results; this review did not rerun that full suite.

The final runtime files inspected for this review were:

| File | SHA-256 |
| --- | --- |
| `background.js` | `4d4193ccac9e7e3ab9b8b6acb53c6d45605b1ae9c18e66d21aade7ab525486a8` |
| `content.js` | `9e33e09b21ca789e3b53aae99b34b40885d581e84f69c1ee2c42585c3e7a84df` |
| `core.js` | `b22ae2027f30bc682cbe8ceb1a83b259e12caff41c1af57fd350f2dbc79ecb81` |
| `popup.js` | `267a0a21a22ed894c6b26c4165d3ea12f528ffdb688d80ac8eabe7111778506d` |

Offline protocol checks do not demonstrate repeated sending in the installed browser. Live verification still requires the installed page-code version, successive completed replies producing successive continuations, and a working Stop without duplicate submission. The latest screenshot cannot prove those results or identify the specific control that failed its earlier match.
