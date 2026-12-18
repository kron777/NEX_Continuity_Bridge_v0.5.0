# NEX Continuity Bridge v0.6.16 verification

## Current change: bounded interface warning text

**18 December 2026 SAST. Owner: existing Web extension-maintenance lane, PR #1.** This is a source repair prompted by new installed screenshots, distinct from the existing installed-browser verification assignment. Standing engineering authority applies; the draft PR hold, other owners, protected reviews, STOPs and Gate 0 pending remain. The automatic prompt was assessed and retained unchanged; zero NEX scientific credit is claimed.

**Evidence and limits.** All 54 baseline files matched commit `1d37ab64cd6d3a229701c862dc57672e47a63e84`, tree `50ed094f48de21d3bf8b71a033c583db0f00e69f`. The latest screenshots show popup v0.6.15, PAUSED Conversation full, and two sent/two prepared. A fresh attempt to inspect the exact target Brave chat found that another Browser session still controls it. No live DOM, installed page version, original warning source, installation or successful recovery was observed.

**Diagnosis.** A real warning makes the existing worker save a terminal pause. The pause stays after the warning disappears. An actual-script probe reproduces two confirmed sends, a genuine length warning, the saved hold after disappearance, and a third send only after explicit restart succeeds. That persistence is intentional and unchanged. Separately, the old alert reader aggregated descendant message/draft/hidden text from a UI alert wrapper. The source repair addresses that demonstrated boundary; it does not establish that the screenshot used this mechanism.

**Repair.** A shared reader traverses bounded visible UI text nodes, pruning recognised message containers, editable fields and non-rendered branches before accessing their text or descendants. It preserves warning siblings, including a genuine warning inside the composer outside its editor. It handles display:contents and visible descendants overriding hidden visibility. Missing structure, shadow content, more than 512 text characters per alert, 256 traversal/ancestry steps or 32 eligible alert roots block conservatively. Readiness, local reply observation and post-send confirmation use the same result. No aggregate alert textContent read remains. The existing worker, popup JavaScript, CSS, permissions, 120-second schedule, exact 994-character prompt, duplicate keys, one-use permissions and Stop policy are unchanged. Runtime/header/manifest/injection identities are 0.6.16.

**Review corrections.** Independent review caught two candidate scope defects: section-based message containers recognised by the existing marker, and excluded message alerts consuming the alert-count limit. Both were corrected and covered before release. The independently reviewed content hash was `6c3a222b4ef16abd101c3984837a963bf18bb72204ccc09a9e1e9effd920b6e6`; the released reader is identical, with only the injection guard changed from 0615 to 0616.

**Verification.** The complete release suite passes **478/478**, zero failures, skipped or cancelled tests. All **30/30** new alert-boundary cases pass. Those same 30 fixtures on unchanged v0.6.15 produce **5 passes and 25 failures**; they include new private-text access, boundary and diagnostic expectations, not 25 live incidents. Independent actual-script guard probes pass **20/20**, with zero aggregate or private text reads. The release also rejects stale v0.6.15 page code. [Full TAP](verification/offline-tests.tap), [targeted cases](verification/v0.6.16-alert-boundary.tap), [baseline comparison](verification/v0.6.15-alert-comparison.tap), [independent audit](verification/v0.6.16-alert-review/independent-audit.json) and [plan](verification/v0.6.16-plan.json) retain the evidence. Simulated DOM/time/transport is not installed verification.

**Next action and owner.** The existing Web extension-maintenance owner completes installed verification when the exact Brave tab is released or fresh user-supplied Check input/version/send evidence is available. Keep document displays closed. After the current reply finishes and any personal draft is preserved, Start automatic continuation rechecks the current alert, completed reply, composer and code versions. A current warning must still block. Record matching popup/page 0.6.16 and successive confirmed sends with preserved drafts, no duplicate/overlap, streaming following and effective Stop before closing the installed check. Do not merge this draft past its specific hold or clear a real warning/Stop automatically. Previous checkpoint and historical evidence remain below.

---

# NEX Continuity Bridge v0.6.15 verification

## Current change: recovering after document previews and focus transitions

**18 December 2026 SAST. Owner: existing Web extension-maintenance lane, PR #1.** The user requested a trace and repair of repeated posting stalls, then suggested that opening documents might be the trigger. Existing standing authority covers this source correction, tests and delivery to the same project destination. The 994-character autoprompt was assessed and retained because the fault occurs before prompt preparation, in page readiness. The interval remains 120 seconds. This work earns no NEX scientific credit; specific holds, owners, protected reviews, STOPs and Gate 0 pending remain.

**Starting evidence.** All 43 v0.6.14 baseline files matched pushed commit `99777443b73f03d96d618af9bd29f16ef3f582a1`, tree `5ce5569b80641ec41634133786419d90e8937ba6`. The screenshots explicitly show v0.6.14, 89 checks, two sent/two prepared, and an overdue continuation. The recent log reads Dialog open, Chat tab is hidden, then Another control has focus. This establishes the blocker categories and installed version, but not the exact focused DOM element or which preview was open.

**Trace and reproduction.** The background worker retains the expired deadline during a temporary dialog, hidden-tab or control-focus hold. No new reply key is consumed before a ready reply is reserved. The old page classifier accepted only the page body/root, composer or currently found reply-toolbar controls. A plain main-conversation wrapper or saved-file link receiving restored focus could therefore block indefinitely. The old observer also lacked focusout recovery when focus returned to the body without a new focusin. Independent actual-script probes reproduced all three recovery failures after two successful sends. The popup headline is the last sampled state; an old Dialog/Hidden label can persist if focus prevents the next sample.

**Correction.** Passive conversation surfaces now require one visible main containing the same connected composer, visible connected nodes and benign semantic ancestry. Known same-origin saved-file/Page links are recognised inside that main. An otherwise interactive opener requires a trusted activation observed through a dialog or hidden-tab transition; the exception binds its exact node, editor, main, route and monitor arm. The extension never activates the opener or dismisses a document. An open preview, menu, expanded action, widget, editing field, foreign form, sidebar or ambiguous main remains blocked. A deferred, coalesced focusout observation rechecks readiness after activeElement settles. Native dialog `open` changes also wake observation. Stop clears the pending wake and opener record; unrelated trusted activation or route/editor/opener replacement cannot transfer the exception.

**Review corrections.** Independent review of the first candidate found four guards requiring correction: unknown roles, application-role ancestry, an expanded reply More button, and a real dialog nested inside an assistant article. All four now remain at two sends/two consumed keys. Dialog detection no longer excludes a genuine modal merely because it has message ancestry. Opener/dialog observation also runs with native message IDs before the toolbar-only tracking return. Escape and literal pagehide retain their existing Stop/disarm behaviour; preview recovery cases use the close control, not Escape.

**Diagnostics and protocol.** Check input adds only allowlisted focus `kind`, `tag`, `role` and `scope`. Popup rendering rejects unknown metadata and tolerates older page responses. No label, document name, href, field value or conversation text is exposed. Popup/page command and field contracts match. Background JavaScript is byte-identical to v0.6.14; core changes only version and the focus diagnostic label. The prompt, 120-second due time, draft/attachment protections, quiet period, reply settlement, exact prepared binding, one-use authorization and uncertain-send rules are unchanged. Manifest permissions and content-script order are unchanged. Scrolling continues through the existing presentation path and its guards.

**Executed verification.** The release suite passes **447/447**, with zero failures, skips or cancellations. It includes **35 new integrated focus cases**, **four popup diagnostic cases**, and one additional stale-version gate. The same 35 focus fixtures against unchanged v0.6.14 yield **19 passes and 16 failures**. Some failures require new diagnostics or reaching a newly allowed path; for example the focus-handler draft case never reached editor focus on the old version. These do not establish 16 separate live incidents or old draft deletion. The repaired tests verify third and fourth continuations across completed replies, native-ID and toolbar layouts, ARIA/native previews, tab return, focusout-only recovery, open-attribute wake, durable keys, drafts and Stop. Independent probes separately verify three corrected recovery paths and four preserved active-control/modal guards. DOM, timing and transport are simulated while the actual scripts execute.

Evidence: [full release TAP](verification/offline-tests.tap), [same-fixture v0.6.14 comparison](verification/v0.6.14-focus-comparison.tap), [independent audit and receipts](verification/v0.6.15-focus-review/focus_protocol_audit.json), and [release evidence](verification/v0.6.15-evidence.json). The [previous 407-case report](verification/v0.6.14-offline-tests.tap) is preserved byte-for-byte. The independent audit tested content hash `9b46a532c025dda86f5dad59e94d2aa4ff67ec720859ab25b4239f17c5372711`; the release hash `15a76e41c8c6bcfc91bd5ba99f81966b8503e793d731af6a6d4d14ff318eded0` differs only in the two versioned injection-guard identifiers. The complete release suite ran after that rename.

**Primary references.** The [HTML dialog close algorithm](https://html.spec.whatwg.org/multipage/interactive-elements.html#dom-dialog-close) can restore the previously focused element. [Document.activeElement](https://developer.mozilla.org/en-US/docs/Web/API/Document/activeElement) identifies the focused element; [Document.hasFocus](https://developer.mozilla.org/en-US/docs/Web/API/Document/hasFocus) is a separate page-focus check. These support testing restored focus; they do not prove that this ChatGPT preview uses native dialog markup or that the exact live element was observed.

**Delivery and resume evidence.** Manifest, core, popup header and page injection guard identify v0.6.15. The connected Brave browser still reports the target chat owned by another Browser session. No live DOM inspection, update installation or v0.6.15 send was performed. Keep the existing PR draft until the installed check is recorded: matching popup/page code, successive confirmed sends, recovery after closing a document preview, following the bottom as replies grow, preserved drafts, no overlapping or duplicate sends, and working Stop. The next action belongs to the existing extension-maintenance owner; reopen source only for a demonstrated regression or a changed UI contract. Publishing a document link alone is not evidence of an open modal, and no scientific blocker is being inferred from this UI issue.

## Historical v0.6.14 change: following streamed text and recovering missing loading metadata

**18 December 2026 SAST. Owner: existing Web extension-maintenance lane, PR #1.** The user explicitly requested following the bottom as text appears and repairing another posting failure. Standing maintenance authority covers the source, tests and Git delivery. The scientific checkpoint and other owners remain unchanged. The exact 994-character standing-approval prompt was assessed and retained: the demonstrated failures are in UI following and connection metadata, not prompt wording. This maintenance earns no NEX scientific credit; Gate 0 remains pending.

**Starting evidence.** All 35 files in the v0.6.13 baseline were checked against pushed commit `9edd6ff25a827e248099af5cc517938900486148`, tree `672516c2763b226a3cdd250fb4efc7914e5780f8`. The latest user screenshot shows a confirmed continuation, a running reply and then “Conversation connection changed · Conversation changed.” Its popup version is outside the visible crop. That log identifies the route-change category, but not the URL values or browser event sequence that produced it. The installed cause cannot be inferred from the screenshot alone.

**Reproduced scrolling failures.** A one-second throttle discarded final mutations without scheduling a trailing attempt. Layout-only growth was missed, and the 12-second pause after a trusted wheel event had no expiry wake. An inner pane already at its bottom could prevent following an outer conversation pane; the document scrolling root was excluded. Removing a whole toolbar group during generation also discarded the remaining presentation anchor. Independent review reproduced that last gap in the initial candidate, and the final correction retains the positively identified in-main ancestor chain for the same main region and composer.

**Scrolling repair.** A coalesced 250-millisecond visual scheduler now guarantees a trailing attempt and retries after the existing quiet period. A ResizeObserver observes identified content ancestors as well as fixed-size panes. The follower walks eligible ancestors through the document scrolling root, without visiting sibling sidebars. Its cached ancestor chain is only a presentation aid; it is never consumed as a reply identity, completion receipt or send permission. Every delayed attempt rechecks the arm, route, Stop, composition, visibility, focus, modal, unique composer, draft and attachment conditions. Disarm cancels follow work and disconnects size observation. After following, the existing observer/recovery path may recognize a newly exposed completion; the original three-second settlement and 120-second send deadline still apply. The whole presentation helper isolates exceptions from reply observation and confirmed-send accounting.

**Connection repair.** Three worker paths previously classified absent or empty `Tab.url` as a different conversation before the existing same-document loading recovery could run. The correction accepts that metadata gap only while `status === 'loading'` and only when any known pending destination matches the original route. Sending remains blocked during loading. Completion must still prove the original route, document, arm and page-code version. Explicit different event/sender/content URLs, different committed routes, replaced documents, Stop and reserved/attempted-send uncertainty retain their existing terminal behaviour. This is a reproduced candidate cause for a false HOLD, not proof that it occurred in the installed browser.

**Primary API references.** [MutationObserver](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver) covers DOM tree changes; [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver) reports element size changes. The [Chrome Tabs contract](https://developer.chrome.com/docs/extensions/reference/api/tabs#type-Tab) documents `url` and `pendingUrl` as optional, and the committed URL can be empty. These contracts justify covering size-only growth and treating missing loading metadata as unknown. They do not justify bypassing identity proof or assuming an actual navigation was harmless.

**Executed verification.** The final 32 new regression cases run unchanged v0.6.13 runtime scripts with the same new fixtures: **17 pass, 15 fail**. On v0.6.14, **32/32 pass**. The complete suite passes **407/407**, zero failures and zero skips. This includes second and third automatic continuations after late streamed completions, no extra two-minute wait for an already-due eligible continuation, actual click spacing, one durable key per continued reply, no overlap, actual remaining scroll distance, no sidebar attempts, preserved drafts and Stop. Some baseline failures assert entering the new recoverable loading state before exercising Stop or replacement; they do not mean the old Stop guard allowed a send. The tests simulate UI, geometry and extension transport while executing the actual runtime scripts; they do not demonstrate installation or live ChatGPT operation.

Reports: [unchanged baseline comparison](verification/v0.6.13-streaming-comparison.tap), [focused passing cases](verification/v0.6.14-regressions.tap), [complete test report](verification/offline-tests.tap), [independent geometry review](verification/v0.6.14-geometry-review.json), [resize lifecycle review](verification/v0.6.14-resize-cleanup-review.json) and [release evidence](verification/v0.6.14-evidence.json). The previous [374-case v0.6.13 report](verification/v0.6.13-offline-tests.tap) is preserved byte-for-byte. Independent review found no remaining blocking issue in the reviewed scope after the ancestor correction. Initial ResizeObserver delivery settles with only the normal 120-second timer; Stop disconnects all targets, and a late callback has no effect. These reviews are extension checks, not protected NEX scientific review.

**Delivery and resume condition.** The manifest, shared core, page injection guard and popup header identify v0.6.14. Popup JavaScript/CSS, manifest permissions and load order, prompt bytes and core decision logic apart from the version are unchanged. The target Brave tab is still controlled by another Browser session, so no live DOM inspection, installation or v0.6.14 send was performed. Keep PR #1 draft for the existing installed check: matching popup/page version, bottom following through incremental text and late size growth, sent count 1 → 2 → 3 across completed replies, no duplicate/overlapping sends, preserved drafts and a working Stop. Revisit code only on a demonstrated regression or a changed UI/connection contract; do not count unchanged checks as new progress.

## Historical v0.6.13 change: scrolling with toolbar-only replies

**18 December 2026 SAST. Owner: existing Web extension-maintenance lane, PR #1.** The user's explicit request to scroll after posting and standing maintenance approval cover this repair. NEX Development revision 1134 and Dashboard revision 111 returned no changes; existing NEX scientific work and owned tracks were not reopened. The 994-character automatic prompt was assessed and retained: the reproduced fault is in page geometry handling, not the continuation instruction. This work earns no NEX scientific credit.

**Prior evidence and expectation.** Baseline commit `f7b826535552c3161a001d402eacab29a01fc539` introduced v0.6.12 scrolling. Its content file SHA-256 is `4a40010fbf980b48e7f27c861ca391a25a5a8f908c76d6d02e3a9ff433ac57d4`. The new helper required a structural turn container, while the existing toolbar fallback intentionally supports replies without one. The producer is a UI mutation or confirmed send; the receiver is the conversation scrollpane, followed by the unchanged completed-reply detector. Expected outcome: expose the next long reply, then admit only one continuation after the original deadline and existing completion checks. The [predeclared scope and controls](verification/v0.6.13-plan.json) were saved before comparison.

**Reproduced comparison.** Eight new cases ran the actual v0.6.12 scripts with simulated UI and transport: **4 passed and 4 failed**. The failed cases were toolbar-only scrolling with an inner scrollpane; toolbar-only scrolling with a scrollpane enclosing main; scrolling despite an unsent draft; and a thrown post-send scroll replacing a successful send receipt. The structural-turn control, lost-focus, disarmed and ambiguous-main cases passed. The [red comparison](verification/v0.6.12-scroll-regressions.tap) is preserved. These are controlled software failures, not four observed installed incidents. The previous full package check also found one stale release assertion expecting v0.6.11; it is corrected for the new release.

**Change and result.** `followConversation` now accepts only a connected in-main structural turn or already-bound reply control; it does not rediscover a toolbar using the viewport condition that caused the deadlock. It walks that anchor's ancestors, allowing the scrollpane inside or around main while excluding unrelated or sidebar controls. A unique connected composer inside main and empty draft/attachment state are required. Intentional spaces and newlines count as a draft. The existing quiet period, focus, visibility, route, modal, Stop, one-second presentation throttle and one-container limit remain. The whole presentation helper isolates exceptions so the monitor and verified send receipt continue. No timer, send command, new reply identity, token, approval inference or completion bypass was added.

**Verification.** All **9/9 focused cases pass** after strengthening the sidebar oracle to record attempted calls and adding whitespace-only draft protection. The [green report](verification/v0.6.13-scroll-regressions.tap) proves three continuations across two long replies in structural and toolbar-only layouts, 120-second spacing, unique consumed keys, no interruption of an active reply and no sidebar scroll attempt. The [full suite](verification/offline-tests.tap) passes **374/374**, with **185 integrated content/background cases** and **64 background-state cases**, zero failures and zero skips. Four runtime syntax checks and version parity pass. Background and popup JavaScript, popup CSS, shared prompt and all core decisions outside the version are byte-identical to v0.6.12; manifest permissions and loading order are unchanged. Earlier tests retain their default DOM; the scroll fixture is opt-in. Stale v0.6.11/v0.6.12 page versions are rejected.

**Review and next action.** A separate read-only agent reviewed the actual source diff and test oracle and found no blocking issue; it did not edit implementation or count as the protected NEX scientific reviewer. The 18 December Browser attempt could list Brave tabs, but the target conversation was still owned by another browser session, so live DOM inspection and installed verification could not proceed. Owner remains the existing Web extension-maintenance lane. Resume evidence is the installed popup/page version, the latest reply reaching view after each post, sent count progressing 1 → 2 → 3 across completed replies, preserved drafts, and a working Stop. Keep PR #1 draft until that installed check is recorded. Retain the NEX scientific checkpoint, ownership, holds, protected reviews and Gate 0 pending; revisit this code on a demonstrated layout failure or changed scroll/reply contract.

Date: 17 December 2026 (South Africa).

## Retained v0.6.11 change: standing development approval

Jon explicitly requested complete development, change, approval and publication permissions in NEX continuations to avoid stoppages and circles. The previous 0.6.10 instruction still said that a continuation granted no new permission, approval, publication or live change. This new user amendment is the evidence for changing that wording; it is separate from the earlier reply-detection faults.

Version 0.6.11 carries standing approval to implement, test, fix, install, integrate, commit, push, merge, deploy and publish NEX and extension changes to existing destinations at their current visibility. It directs the receiving conversation not to ask for the same approval again, to resolve routine blockers and to advance other eligible unowned work if one task cannot proceed. The policy explicitly reconciles older generic no-write restrictions with the later user instruction. Specific STOPs, protected reviews, owner assignments and truthful Gate 0 evidence remain separate. The extension conveys the user's authority; it does not invent access or completed evidence.

The current prompt, scope, next action and review criteria are saved in [PROMPT_POLICY.md](PROMPT_POLICY.md). The instruction already applies to this conversation. The installed default requires the updated package and chat refresh. No NEX source, scientific checkpoint or Gate 0 result was changed by this extension maintenance.

## v0.6.11 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **363 passed; 0 failed; 0 skipped**. The [preserved v0.6.11 report](verification/v0.6.11-offline-tests.tap) includes **176/176 integrated content/background cases** and **62/62 background-state cases**. Existing simulated sends exercise the revised prompt through successive continuations, Stop, drafts, busy states, identities, warnings, loading, dialogs and uncertain sends. The existing prompt contract assertion now verifies the user's standing approval and scope instead of requiring superseded no-new-permission language. The release gate also rejects stale v0.6.10 page code.

The prompt is **994 characters**, within the existing 1,000-character bound. Documentation matches the exact generated string. Before modification, all 30 files matched the v0.6.10 delivery manifest. The archived v0.6.10 TAP report is byte-identical to that release.

The source comparison confirms that background and popup JavaScript, popup CSS and integrated/content tests remain byte-identical to v0.6.10. Content changes only its injection guard; the manifest and popup header change only version. Shared-core decision logic outside the prompt and version is unchanged. Browser permissions, load order, manual JSON, cadence, one-use send authorization and Stop/recovery retain their contracts. All four JavaScript syntax checks and the whitespace check passed.

The prompt design and final prompt/policy review received independent read-only review with no blocking issue. Intended receiving behaviours are documented for later real-cycle assessment; neither permission wording nor offline transport tests proves improved NEX outcomes. No installed v0.6.11 test is claimed, and the previously locked browser connection was not retried for this wording change.

Current runtime SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `464e1041b5e03f10cc9913a06ef6f5250a30d5cba1a770f495b166eea0d639b3` |
| `content.js` | `6ec6f4f7f4d63921a2720316ad3c12ca4002102ddd9c1c3b066d29bfede1cb60` |
| `core.js` | `78e65a8a0e91bdfae0bddc9e1caee350cb2eb22837dea6af68d4e7278d6ebb6f` |
| `popup.js` | `64d77c52aa1481ce93e052ad791c95c443863801f842eb8721a0aa1a5e416a6a` |

## Retained v0.6.10 change: useful continuation prompts and per-cycle review

This historical record describes the previous release. Its generic authority restriction is superseded by the standing user approval recorded above.

Jon requested that every automatic continuation assess how its prompts can become more pertinent and useful alongside the NEX work. The preceding conversation contains repeated turns reporting the same owned follow-through and unchanged blockers. That is the observed reason to refine the prompting instructions; it is not new scientific evidence or proof that the transport failed.

The automatic instruction now refers to the latest user direction and verified checkpoint, asks for changes since the preceding cycle, preserves another owner's assignment, retains unchanged checkpoints and gives only a short blocker/owner/revisit status when blocked. Each cycle assesses the prompt's usefulness and makes a specific evidence-backed improvement within existing extension-maintenance authority when warranted. Retaining the wording is valid. Prompt work receives no NEX scientific credit. The [prompt policy](PROMPT_POLICY.md) includes the exact instruction and intended behaviours for later review.

This is a shared-core wording change. The popup preview, clipboard action and background sender call the same `core.prompt()` function. No reply-body parser, adaptive extension state, extra scheduler or automatic prompt-installation path is added. The receiving conversation uses its verified checkpoint to carry useful context forward. The latest user instruction already applies in that conversation even while an older installed extension supplies the trigger.

## v0.6.10 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **362 passed; 0 failed; 0 skipped**. The [preserved executed report](verification/v0.6.10-offline-tests.tap) includes **176/176 integrated content/background cases** and **61/61 background-state cases**. Existing simulated automatic sends use the new shared prompt, including repeated continuations and the existing Stop, draft, busy, identity, warning, loading, dialog and uncertain-send boundaries. The release gate now also rejects stale v0.6.9 page code.

The prompt is **964 characters** and remains within the page's existing 1,000-character preparation limit. Its documentation matches the generated text exactly. All four runtime JavaScript syntax checks and Git whitespace checks pass. Before modification, all 28 source/package files matched the prior v0.6.9 delivery manifest. The retained v0.6.9 TAP report is byte-identical to that release.

Source comparison against the preserved v0.6.9 archive confirms that `background.js`, `popup.js`, `popup.css` and the integrated/content test files are unchanged. `content.js` changes only its version guard; the manifest changes only its version, and the popup HTML changes only its displayed version. Shared-core decision logic outside the version and prompt is unchanged. Permissions, loading order, manual JSON prompts and the 120-second interval retain their prior contracts.

Independent design review supported a checkpoint-relative fixed instruction and bounded per-cycle assessment. It identified no need to add extension state or parse proposed prompts from assistant replies. The documented workflow scenarios are review criteria, not executed model evaluations. Improved relevance, fewer unnecessary repeated checks and useful NEX results must be assessed in later real turns; passing transport tests does not establish those outcomes.

No installed v0.6.10 test was performed. The last direct browser inspection was blocked by another session owning the target chat; this wording update did not retry that connection. The latest instruction takes effect in this conversation immediately, while the packaged default requires installation and refresh.

Retained v0.6.10 runtime SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `464e1041b5e03f10cc9913a06ef6f5250a30d5cba1a770f495b166eea0d639b3` |
| `content.js` | `5e38911eece3fe37af7d4c2dd6f45f362bbfbc3146e56d5b91d46f8c62d3c7ae` |
| `core.js` | `3b35f740a6a22d0844b14501bd9ff624f8032a2bcc8bda747b11b1abff639811` |
| `popup.js` | `64d77c52aa1481ce93e052ad791c95c443863801f842eb8721a0aa1a5e416a6a` |

## Retained installed diagnostic: valid five-action reply, monitor not armed

The supplied screenshot at 22:31 SAST on 17 December 2026 identifies popup and page code **0.6.8**, **NOT ARMED**, **0 sent / 0 prepared**, and this Check input result:

| Signal | Observed result |
| --- | --- |
| Composer | One input, found by accessible label |
| Focus | Held by another surface, including the open popup |
| Reply controls | Two discovered toolbar rows; no turn ID or feedback pairs |
| Latest action row | Five actions: copy / feedback / audio / share / more |
| Tracking | No baseline yet: Not tracking a toolbar yet |

That current five-action row passes the v0.6.8 classifier. The released runtime starts it and completes three automatic prompts in the combined harness, including when an older six-action row is also visible. Check input is read-only and does not start a monitor. Popup focus alone does not prevent baseline arming; the chat must regain focus for actual automatic sending.

The earlier 22:14 screenshot showed **Chat controls unavailable** while not armed. That error is a failed-baseline fallback, not a successful Check input result. The newer diagnostic cannot reconstruct the earlier failed row or its metadata. It does rule out an unknown-action classification on the current five-action row.

An older toolbar visible near the top of the new screenshot has an additional book-shaped control between Share and More. Its purpose and accessible name are not established from the icon. The source correction below handles that placement without guessing its meaning.

## Retained v0.6.9 correction: locate actual actions when an optional control follows Share

Version 0.6.8 requires Share at `length - 2` in both layout validation and anchor lookup. The actual scripts reject **copy / feedback / audio / share / unlabelled-extra / more**, even though every main action is recognised. The same positional defect stalls a five-to-six transition after the first continuation. The reproduced startup failure produces the earlier generic error. This is a verified source defect consistent with the visible arrangement; it is not a claim that the earlier failed installed baseline was captured.

Version 0.6.9 allows the optional region only with a bounded coherent group, exactly one positively identified Copy/Share/More, Copy first, More last, correct order, and recognised reply action evidence before Share. It locates the real anchors by role. Unclassified optional controls are permitted only between Share and More, are described as optional, and are never clicked. Unknown actions before Share, duplicate anchors, wrong order, known conflicts, ambiguous primary identities and unsupported ungrouped layouts remain blocked. Insufficient-semantic layouts keep the established raw-artwork fallback.

The exact prepared binding retains full button order/count, nodes, parents, group, group parent, composer, reply key and one-use permission. Its artwork signature now includes the actual Share control and optional controls even when Share is no longer near the end. Optional remounts and changes to Share/optional artwork after authorization block Send and cannot replay the consumed key. Known middle audio playback remains mutable.

Separately, a recognised primary aria-label or action test ID can no longer be overruled solely by an unclassified auxiliary tooltip. Known contradictions are checked first. An unknown primary name carrying recognised action evidence is classified as ambiguous, preventing that evidence from being concealed inside an optional slot. Title changes now wake inspection. No guessed name was added for the book-shaped control.

Failed startup reports now preserve an allowlisted reason and give specific toolbar/composer guidance. Unknown reason strings are redacted. The worker's reservation, authorization, receipt, Stop and recovery paths are unchanged; the diagnostic change occurs before monitor creation.

## v0.6.9 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **361 passed; 0 failed; 0 skipped**. The [preserved v0.6.9 report](verification/v0.6.9-offline-tests.tap) includes **176/176 combined actual-script cases** and **60/60 background-state cases**.

The 22 new integrated cases cover the currently valid five-action startup with an older extra row, six-action startup, five-to-six-to-five continuation, optional controls appearing and disappearing across **four successive continuations under one monitor**, unique ordered anchors, grouped boundaries, final-send binding of displaced Share/optional controls, tooltip precedence, diagnostic privacy and concealed recognised conflicts. Four new state cases cover two specific startup reasons, unknown-reason redaction and stale v0.6.8 refusal. One older test was corrected because an unknown auxiliary tooltip is not itself a contradiction of a recognised primary action; genuine contradictory metadata remains rejected.

The same 22 cases against runtime files extracted from the untouched v0.6.8 ZIP produced **10 passes and 12 failures**, retained in the [comparison report](verification/v0.6.8-optional-regressions.tap). Some failures are new protection/diagnostic assertions or cases unable to reach the later stage because the old baseline refused; these are not 12 separately observed installed defects. The original [336-case v0.6.8 report](verification/v0.6.8-offline-tests.tap) remains unchanged.

All four runtime syntax checks, manifest permission/loading-order comparison, popup references and version consistency pass. Independent review found and corrected an early classification return that masked known identity evidence in an opaque optional slot. Its follow-up probes reject both known conflicts and concealed duplicate anchors. No remaining blocking source defect was found in the bounded correction. The [protocol audit](PROTOCOL.md) records the unchanged send contracts and additive startup reason.

The most recent direct browser inspection attempt was blocked because another browser session owns the target chat. No installed v0.6.9 repeated-send or Stop result is claimed. The current screenshot proves successful loading of v0.6.8 and its latest control recognition; it does not prove an active continuation loop.

Retained v0.6.9 runtime SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `464e1041b5e03f10cc9913a06ef6f5250a30d5cba1a770f495b166eea0d639b3` |
| `content.js` | `b9b27c54065eb28e7c82325c8959e8570d958457a06ddf1551ac390744994640` |
| `core.js` | `3d8bdfdc3447f2b89ad0590c0804b3a0ab84e5df5324946cd8de58edfa916025` |
| `popup.js` | `64d77c52aa1481ce93e052ad791c95c443863801f842eb8721a0aa1a5e416a6a` |

## Retained installed report: reply controls do not match

The latest supplied screenshot shows automatic sending selected, an active monitor, an empty composer and a finished reply. Local activity on 17 December 2026 (South Africa time) records:

| Time | Observed entry |
| --- | --- |
| 21:50:54 | +120.0 s · Chat has no focus |
| 21:51:52 | +57.4 s · Waiting for verified reply completion · Latest reply controls do not match |
| 21:51:52 | +0.5 s · Waiting for verified reply completion · Latest reply controls do not match |

This identifies the `toolbar-unmatched` detector path. It occurs before reservation, preparation or Send authorization. The screenshot is scrolled below the version header: it does not establish the installed version, exact icon variation or DOM structure. The inspected source baseline is the previously delivered v0.6.7 package.

## Retained v0.6.8 correction: separate action-family recognition from exact reply binding

The untouched v0.6.7 scripts reproduce one successful continuation followed by `tracking / toolbar-unmatched` when a natural six-control row becomes five controls, when Copy changes to a success mark, when feedback changes selection artwork, and when the same labelled icon uses a different SVG representation or resource identifier. These are synthetic valid DOM cases running the actual content/background scripts, not captured live ChatGPT markup.

The old cross-reply signature included the raw SVG data of the first two and last two buttons. Thus a feedback control's artwork became part of reply-family identity. The older six-to-five-to-six test explicitly assigned identical edge shapes to every row and did not exercise the natural separate-vote to combined-vote change. Its name now states that limitation, and an independent natural transition case covers it.

Version 0.6.8 classifies exact known action labels and recognised action test IDs, rejecting unknown or contradictory accessible labels. A bounded common group must contain exactly the eligible row controls before relaxed comparison is used. Grouped rows with five or more controls compare Copy, Share and More anchors; known semantic identities tolerate artwork changes, while an unlabelled anchor still requires the original exact artwork. The variable feedback/audio area can change arrangement. Ungrouped layouts retain the original strict raw comparison. Four-control layouts require the same count and compatible known roles before any artwork shortcut; complete matching semantic roles permit their artwork to change.

This change concerns recognition between replies. The prepared reply retains its exact control nodes, direct parents, raw candidate edge signature, action categories, composer and reply key. The frozen binding now also includes the common group and its parent. Changes after authorization cannot rebind or replay the reservation. Real observed generation, one newly appended latest row, connected ordered prior anchor and settling remain required for later continuations. No automatic re-arm or replacement baseline is used.

The new Check input diagnostic reports only counts, allowlisted action categories, grouping flags and comparison outcomes. It includes no raw labels, SVG markup, reply text or draft text. Explicit unsupported labels deliberately wait. A fully unlabelled grouped row is recognised through bounded structural and outer-artwork compatibility; this is not a claim to infer arbitrary feedback semantics.

## v0.6.8 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **336 passed; 0 failed; 0 skipped**. The [preserved full report](verification/v0.6.8-offline-tests.tap) includes **155/155 combined actual-script background/content cases**, **56/56 background-state cases**, and all existing suites.

Thirty-one new integrated cases cover natural six/five transitions, Copy and vote state, inline SVG versus references, changing resource IDs, aria-label/title/mixed metadata, partial unlabelled anchors, unknown and conflicting controls, strict four-control rules, grouping, consumed replies, frozen artwork/identity/group changes, diagnostic privacy and invalid initial toolbars. One scenario observes **five successive automatic prompts** under the same monitor through changing layouts, audio, focus and a dialog, asserting unique keys and no overlapping generation. The fixture's default raw SVG tokens no longer double as artificial accessible labels.

The same 31 cases against the exact preserved v0.6.7 runtime produced **6 passes and 25 failures**, retained in the [comparison report](verification/v0.6.7-toolbar-regressions.tap). These failures include newly required rejection and diagnostic behavior as well as reproduced stalls; they are not evidence of 25 separate installed defects. The untouched v0.6.7 source hash was checked before the comparison, and its [303-case full report](verification/v0.6.7-offline-tests.tap) is retained.

The added package-version test compares the shared core, manifest, popup header and content injection guard; the stale-page test now rejects v0.6.7. All four runtime JavaScript syntax checks pass. The manifest permissions and loading order are unchanged, the background worker is byte-identical to v0.6.7, and the core changes only its version.

The [completed protocol audit](PROTOCOL.md) checked configuration, baseline, watch, sample, reservation, one-use send authorization, receipt, loading recovery, Stop and the additive diagnostic contract. The sender/receiver fields and identities agree. Independent detector review identified and corrected a four-control early-return ordering issue, then passed all eight targeted boundary cases. No remaining blocking source defect was found in this bounded correction.

Brave was reachable, but the target chat was owned by another browser session. Its exact live toolbar variation could not be inspected. No installed v0.6.8 consecutive-send or Stop result is claimed.

Retained v0.6.8 runtime SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `4d4193ccac9e7e3ab9b8b6acb53c6d45605b1ae9c18e66d21aade7ab525486a8` |
| `content.js` | `9e33e09b21ca789e3b53aae99b34b40885d581e84f69c1ee2c42585c3e7a84df` |
| `core.js` | `b22ae2027f30bc682cbe8ceb1a83b259e12caff41c1af57fd350f2dbc79ecb81` |
| `popup.js` | `267a0a21a22ed894c6b26c4165d3ea12f528ffdb688d80ac8eabe7111778506d` |

## Retained installed v0.6.6 report: a dialog erased reply tracking

The supplied v0.6.6 popup remains **AUTO · REPLY TOOLBAR**, with **Continuation due · resumes when ready**, **13 checks**, and **1 sent · 1 prepared**. Its Local activity on 17 December 2026 (South Africa time) shows:

| Time | Observed entry |
| --- | --- |
| 21:17:16 | +121.0 s · Dialog open |
| 21:18:57 | +100.5 s · Waiting for verified reply completion · Reply tracking is unavailable |
| 21:18:58 | +1.4 s · Waiting for verified reply completion · Reply tracking is unavailable |

This establishes an armed monitor with one recorded send and a subsequent tracking failure. The screenshot does not identify the dialog, prove that the popup itself caused it, or expose the content-script state directly.

## Retained v0.6.7 correction: retain the observed reply across a normal dialog

The actual v0.6.6 scripts reproduce this sequence. `observeBusy()` previously called `resetCycle()` for every visible dialog. After the first automatic send, the initial reply key had been consumed and the send barrier remained set. Closing the dialog left no tracked reply, so later ready checks reported `tracking-lost` indefinitely unless another generation was observed.

Version 0.6.7 treats a normal dialog as a temporary no-send condition. It retains the original cycle, observed generation, anchor, editor, exact candidate controls, reply identity, reservation, consumed keys and deadline. On the first modal-free observation, an existing candidate's settling time restarts. Normal reply verification still requires a genuinely observed generation and one matching completed reply. Recovery does not arm a new monitor or invent another first continuation.

Retaining the candidate's exact nodes allows the existing same-composer input-only redraw recovery to work. Retaining the previously observed idle edge distinguishes a later generation from the earlier response. Entire extra generations hidden by a dialog leave ambiguous new rows and remain blocked. Explicit interface warnings, including nonempty alert dialogs, are inspected before ordinary dialog recovery and retain the existing conservative treatment. Stop, page changes, drafts and uncertain sends remain protected. A dialog that appears after a send reservation still blocks the final action and cannot replay that consumed attempt.

## v0.6.7 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **303 tests passed; 0 failed; 0 skipped**. The [preserved full TAP report](verification/v0.6.7-offline-tests.tap) is included. The actual-script combined background/content harness passes **124/124**, and the background state suite **54/54**.

The 15 dialog regression cases cover the reported sequence during generation and after completion, second and third sends without re-arming, preserved deadlines, three fresh seconds of settling after closing, input-only redraw with exact controls, and a separately observed later generation. Negative cases retain no-new-reply, Stop, uncertain-send, navigation, replaced-anchor, replaced-editor-and-reply, user-draft and post-authorization protections. They also reject an entire unobserved extra generation and a transient nonempty alert dialog.

The same 15 cases against the untouched v0.6.6 core, background and content scripts produced **11 passes and 4 failures**. All four failures concern the reproduced recovery loss: dialog during generation, dialog after completion, closing before the due time, and input-only redraw during a dialog. The [comparison TAP report](verification/v0.6.6-dialog-regressions.tap) retains the executed failures. This is a source-backed simulation comparison, not four independently established installed incidents. The original v0.6.6 package and [286-test report](verification/v0.6.6-offline-tests.tap) remain unchanged.

Two new compatibility checks reject stale v0.6.5 and v0.6.6 page code after upgrading. All four runtime JavaScript syntax checks, popup element references, version consistency, unchanged permissions and Git whitespace checks pass. Independent source review checked modal retention, exact reply identity, input redraw, later generation, explicit warnings and consumed-send boundaries.

Brave was reachable during this repair, but the target NEX conversation was owned by another browser session. No live v0.6.7 installation, second send or Stop result is claimed. A complete installed check remains necessary. The source fix is verified by the executed cases above.

Retained v0.6.7 runtime SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `4d4193ccac9e7e3ab9b8b6acb53c6d45605b1ae9c18e66d21aade7ab525486a8` |
| `content.js` | `f2fec4c7100f4b731e02bf5093318fa05a7443c12a7fccdc87d62b6c5d7e8227` |
| `core.js` | `21d9f9e4304900ced861a8dc4e9ede33f1d713dfef43c0cf952542cafb256c81` |

## Retained installed v0.6.5 report: one send, then a permanent connection hold

The installed popup identifies **v0.6.5**, **PAUSED**, **Tab changed or reloaded**, and **1 sent · 1 prepared**. Local activity on 17 December 2026 (South Africa time) records:

| Time | Observed entry |
| --- | --- |
| 20:00:34 | Send authorised · final checks |
| 20:00:34 | Continuation sent · response started |
| 20:02:34 | +120.6 s · Reply in progress |
| 20:04:35 | +121.0 s · Reply in progress |
| 20:06:34 | Tab changed or reloaded |

The first send and subsequent permanent pause are established. The old label combined several triggers: a loading tab event, a scheduled sample observing loading, a page unload, a changed route, and a changed tab during final send authorization. The screenshot does not prove a manual refresh or identify which trigger occurred on the installed browser.

## Retained v0.6.6 correction: preserve a verified existing document through loading

The exact v0.6.5 scripts reproduce the reported sequence in the browser simulation when a loading event is delivered while the original content document and conversation remain unchanged. They also pause permanently when an authenticated sample from that document observes the same-route tab temporarily loading. Later completion does not restore either case. Query or fragment URL changes without a loading signal are controls and do not reproduce the pause.

Version 0.6.6 treats same-route loading as a temporary no-send state. It retains the original arm, document identity, reply cycle, consumed keys and due time. After loading completes, a read-only top-frame handshake must match the original still-armed page, conversation and code version. Only then may the same monitor resume normal guarded checks. It does not call the baseline or arm functions during recovery.

Identity verification runs outside the serialized storage queue. Its result must still match the current saved monitor and loading attempt. A later Stop, navigation, page replacement or pending uncertain action cannot be undone by a delayed reply. Loading blocks new reservations; final send authorization remains conservative once a reply has already been reserved.

A genuine page unload or replacement remains a hold with a specific reason. This is necessary in toolbar-only mode: its reply keys are tied to the original arm and observed cycle. A new arm could otherwise give an already consumed toolbar a new key. The correction does not infer a fresh reply from reloaded controls or silently replay an uncertain send.

Chrome documents tab loading status separately from content-script messaging in the [Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs/). The extension uses its existing document token to verify page continuity; no new permission or conversation-text collection is introduced.

## v0.6.6 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **286 tests passed; 0 failed; 0 skipped**. The [preserved v0.6.6 TAP report](verification/v0.6.6-offline-tests.tap) is included. The combined browser simulation passes **109/109** and background state suite **52/52**. All four runtime JavaScript files pass syntax checks; all 24 popup references, version consistency, unchanged permissions and Git whitespace checks pass.

The five added state cases cover complete-only events during both pending-send states, terminal unload and Stop reports during loading, a bounded identity timeout, and worker restart with persisted loading state. Existing authorization cases also assert distinct inactive/loading/route reasons and retained uncertainty.

The 14 added combined background/content lifecycle cases pass with the current runtime. The main positive test preserves the original monitor, document, baseline, deadline and running cycle across loading, then confirms the second and third automatic continuations. The sample-only and delayed-event cases also resume without another baseline or watch action.

Negative cases retain a genuine replacement-document hold, stale or absent page-code evidence, local disarm, Stop during a delayed identity reply, changed routes, superseded loading attempts, pending and attempted sends, a document replacement between verification and wake, and existing user draft text.

The same 14 cases were run against the untouched v0.6.5 archive by substituting its exact core, background and content scripts in Node memory. The result is **1 pass and 13 expected failures**, preserved in the [comparison report](verification/v0.6.5-loading-regressions.tap). The first three failures show the lost continuation across loading. Other failures concern missing recovery protocol or new diagnostic assertions; they are not evidence of 13 separate installed defects. The archived version already blocked conservatively in several negative cases.

Independent source review checked the document identity, Stop, pending-action, deadline and background-restart boundaries. All these checks use source-backed simulation or review. The installed-browser outcome remains unverified.

The runtime bytes did not change during the final suite. The independent review and final execution used these SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `background.js` | `4d4193ccac9e7e3ab9b8b6acb53c6d45605b1ae9c18e66d21aade7ab525486a8` |
| `content.js` | `cfba298865fd2928fe967fd2b6661b825c361932b3e7a8120f0dff5a94247cb7` |
| `core.js` | `41002d2ef63e88820270aafbbde6bd18916f0a324fd31ccd07de53b6f920a8b3` |


## Retained installed v0.6.4 report

After v0.6.4 was installed, a continuation prompt reached the conversation and the user reported that it appeared to be working. The later screenshot shows **v0.6.4, AUTO · REPLY TOOLBAR, 12 checks, 1 sent, 1 drafts**, an empty composer, a completed response and **Chat has no focus · close this popup and click the conversation**. The user reports that the next continuation did not populate the empty input.

The record supports one successful continuation and a subsequent stall. The old draft counter is cumulative and includes the sent prompt; it does not prove that an unsent draft remains. The screenshot does not establish that every earlier check was focus-blocked or identify any separate reply-tracking failure. Live consecutive sends and Stop with v0.6.5 remain unverified.

## Retained v0.6.5 correction: an overdue continuation did not resume

The actual v0.6.4 scripts reproduce the screenshot's **12 checks / 1 sent / empty input** state when focus is absent at the scheduled checks. A blocked check updates `last`; both the content timer and background eligibility gate then wait another 120 seconds. Returning focus updates observation but does not request a sample. Even a forced verified-ready sample one millisecond later is refused for another 119,999 milliseconds. The reply itself can still be valid, so this timing defect is independent of reply detection.

Version 0.6.5 separates the continuation's `nextDue` deadline from the last diagnostic check. Automatic temporary holds preserve that deadline. A verified reservation, baseline or already-used reply advances it normally. The original timer remains a 120-second fallback; an overdue hold never creates a zero-delay polling loop. Manual mode retains its previous cadence.

While automatic mode is armed, focus return, visibility return and relevant interface changes can wake an already-due continuation. It still requires the foreground focused chat, a ready empty input, the 12-second input quiet period and the existing reply-settling checks. Repeated typing extends that quiet period. Every wake follows the same background authorization, durable one-use reservation and final pre-click checks as a timer-driven sample. Stop clears recovery timers, and old-arm callbacks cannot inherit a new arm's deadline.

Two further repeat-cycle failures were reproduced in the actual scripts and corrected:

- A distinct observed generation after an observed completion starts a new tracking cycle even when the completed reply never reached a scheduled sample. This does not accept arbitrary extra toolbars during continuous generation; that ambiguity still holds.
- A captured completed reply may outlive its input DOM node. Before reservation, automatic mode can reconnect to a unique ready replacement input only within the same connected composer and with the exact same finished reply controls, signatures and parents. Replaced controls, a different composer, a user draft and any already-reserved send reject this recovery.

The popup now distinguishes **Continuation due · resumes when ready** from a future scheduled check. The counter label is **sent · prepared**, making its cumulative preparation count explicit.

## v0.6.5 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **266 tests passed; 0 failed; 0 skipped**. The [preserved full TAP report](verification/v0.6.5-offline-tests.tap) is included in the repository and unchanged v0.6.5 package. All four JavaScript files pass syntax checks; popup element references, release-version consistency and Git whitespace checks pass.

The combined background/content suite passes **95/95**, including all 80 prior cases and 15 new cases. The new scenarios cover overdue focus recovery, the exact twelve-check history, completion after a running check, return from a hidden tab, repeatedly extended typing quiet periods, distinct intervening generations and a completed reply surviving an input redraw. Negative cases retain draft text and consumed keys, reject ambiguous or replaced reply controls and a different composer, prevent early sends, and stop a wake or final click when Stop or lost focus intervenes.

The same 15 new cases were run against the exact preserved v0.6.4 `core.js`, `background.js` and `content.js`, substituted only in Node memory. That comparison produced **7 passes and 8 failures**. The [comparison TAP report](verification/v0.6.4-repeat-regressions.tap) records the failures: seven expose recovery paths absent in the old runtime, and the eighth cannot reach the new overdue authorization path needed for its final-focus-loss assertion. The identical cases all pass with v0.6.5. This is a scoped regression comparison, not a claim that eight distinct live causes occurred.

Background coverage verifies the authoritative due time, busy and hidden holds, legacy-session deadlines, unchanged manual cadence, stale-arm wakes, clock rollback, concurrent samples, no catch-up burst and rejection of page code v0.6.4. The preserved v0.6.4 241-test report remains [available separately](verification/v0.6.4-offline-tests.tap).

These results use the actual extension scripts with simulated browser controls. They do not establish the installed v0.6.5 outcome.

## Retained correction after the prepared prompt was not sent

The supplied screenshot records 17 December 2026, South Africa time, at 18:39:13: **Waiting for draft confirmation**, **Sending continuation · waiting for response to start**, then **Send blocked · inspect the composer**. The complete continuation remains in an expanded input with an enabled Send control. In the v0.6.3 source, that middle log entry occurs when durable authorization succeeds, before the final page check and click. The evidence narrows the failure to those final checks or next-cycle setup; it does not establish which condition changed.

The actual scripts reproduce two independent false blocks after authorization:

- Replace only the enabled Send DOM node while leaving the composer, exact draft and reply unchanged. The old identity comparison rejects the replacement without clicking.
- Keep the same toolbar nodes but move them above the viewport, or expand the composer above their position. Geometric discovery loses the reserved reply and blocks before clicking. The same changes can also occur immediately after insertion.

Version 0.6.4 freezes the verified reply before insertion. The post-insertion row check retains the same connected button nodes, their parents and full signature, the same editor and composer region, a bounded horizontal lane, and the absence of a newer row. It omits only the vertical composer/viewport cutoffs that own insertion can change. Next-cycle setup uses this same frozen anchor and captures the existing controls immediately before the click. Native message IDs and feedback-pair mode keep their corresponding identity checks.

The current unique connected enabled Send is reacquired from the same freshly verified composer. An old Send object's identity is no longer required. Exact-prompt, focus, route, generation, Stop, warnings and duplicate controls remain. There is no synthetic Enter fallback. Only allowlisted failure reasons enter the status and Local activity. The pre-click log now reads **Send authorised · final checks**; it no longer suggests that a submission has already started.

The final screenshot is compatible with both reproduced defects but does not prove either as the unique live cause. A transient loss of focus could also block this stage. The new diagnostics distinguish those outcomes.

## Earlier correction after the installed v0.6.2 activity log

The supplied activity screenshot records 17 December 2026, South Africa time: at 17:32:05 and 17:34:05, the chat was unfocused; at 17:36:05, the next 120-second check reached **Waiting for your next message**. In v0.6.2 that last label is the row-mode `sendFirst` state: no cycle exists and no usable marker is available. Focus alone is no longer the explanation at that check. The log does not identify which DOM or submission event invalidated the marker.

Read-only reproductions of the actual scripts produced the exact `unfocused → unfocused → sendFirst` sequence for an enabled screenshot Send with unfamiliar preview markup, a hidden-tab event after observed generation, empty Enter, a missed send handler, a replaced composer, and replaced baseline toolbar buttons. Focus loss without those other changes preserved a recognised cycle and allowed a send.

Version 0.6.3 separates the initially authorised continuation from volatile DOM references. Rebinding preserves its original identity and is restricted to the unused initial attempt. The binding is frozen before a reservation; final send checks never rebind it. A recognised submission or observed generation prevents fallback to an old completed toolbar. Later continuations still need observed generation and a new completed reply.

The correction also preserves already observed generation across temporary visibility loss, treats a unique enabled composer Send as sufficient evidence of trusted manual send intent, and leaves the initial marker intact on empty Enter. Distinct replies may have different optional middle toolbar actions while matching the same stable edges. Recovery states carry specific reasons into Local activity.

## Earlier correction after the installed v0.6.1 report

The supplied screenshots establish that page code v0.6.1 loaded and that automatic mode armed. A later screenshot shows two checks, zero sends and the combined visibility/focus message. Another shows the popup closed, read-aloud playback active, and no visible continuation. These screenshots do not expose the installed DOM attributes or identify every internal state.

The actual extension scripts reproduced four independent failures in a simulated browser:

- A generic Stop button outside the composer can be treated as generation when the page lacks the old message wrappers. Clicking that button can also stop the monitor.
- Changing a playback icon within the first four toolbar icons can invalidate the match for the same finished reply, or leave the next reply unmatched after arming during playback.
- Focus left on a reply control can pass polling, consume a reply reservation, then block before text insertion.
- A trusted manual message containing only an attachment can discard the initial reply marker without starting a generation observation.

Version 0.6.2 scopes generic Stop detection to the recognised composer, uses the same generation detector for all decisions and receipts, and matches stable toolbar controls around the mutable middle playback action. Passive focus on a recognised reply toolbar is accepted after the existing quiet period. Competing-control focus is checked before reservation and remains a temporary hold. Trusted manual attachment-only sends can establish an observed cycle, while automatic sends continue to reject attachments.

The popup closes after a successful automatic start. Hidden tabs, an unfocused page and a competing focused control have distinct status messages. Check input reports page focus as well as the loaded version. These changes do not remove the hidden-tab or page-focus restrictions.

The screenshot makes playback a relevant explanation; the reproduced source defects are confirmed separately. Without access to the installed DOM and activity state, they are not labelled a complete live root-cause trace.

## Correction after the v0.6.0 installation report

An empty rich-text paragraph can have rendered `innerText = "\n"` while its actual `textContent` is empty. Version 0.6.0 treated that display line break as a draft, skipped toolbar recognition and then reported a missing message ID. The exact failure was reproduced with one input, one visible toolbar and no turn ID in the existing test harness. Version 0.6.1 uses actual composer text for draft presence, while retaining separate exact-text verification for insertion. Actual whitespace and attachments remain protected.

Arming now reports recent typing and existing drafts directly. It checks that the popup/background and page script versions match; stale page code receives explicit refresh guidance. Check input also displays the page code version.

The supplied live diagnostic showed one recognised toolbar, no turn ID, active generation and two inputs. A diagnostic Question card accounted for the second input. The generation and multiple-input protections remain. This screenshot does not establish that the reproduced newline defect caused the original installed-browser failure.

## Finding and change

The v0.5.0 source at `3af560a6722190afde2da20c26b7803d645bb038` already checks every 120,000 milliseconds. It only prepares drafts or reminders and has no automatic-send option. The supplied browser screenshots show reminders-only operation with drafts locked. The installed version was not independently read.

The v0.6.0 candidate adds an explicit automatic-continuation option. Start applies to one selected conversation. The first eligible check may continue from its finished baseline; each later completed reply may be used once. A running response is allowed to finish. Manual draft and reminder modes remain available, and existing settings do not silently gain automatic sending.

Before clicking the visible Send control, the extension verifies the exact prompt, composer, current conversation and reply, and records one durable send authorization. A successful receipt requires a visible generation control and the current composer clearing, without a conflicting alert. Unknown outcomes pause and retain the reservation.

## Earlier v0.6.1 verification

`node --test tests/*.test.cjs`: **183 tests passed; 0 failed; 0 skipped**.

- 115 retained checks for the existing timer, reply detectors, drafts, identity, inputs, warnings, persistence and Stop behaviour.
- 26 additional background/core checks for automatic start, timing, one-use authorization, duplicate suppression, interrupted writes and recovery.
- 31 combined background/content checks using the actual extension scripts with simulated browser controls. These include two consecutive automatic cycles with native message IDs, feedback pairs and unlabelled reply toolbars; contenteditable insertion events; manual mode; Stop; existing drafts and attachments; errors; and uncertain or ambiguous send receipts.
- Nine added regressions cover empty rich text, real whitespace, recent typing, attachments, active generation and a second input. The combined contenteditable-cycle check also now includes a rendered newline when empty.
- Two added compatibility checks reject missing or stale page versions and allow a matching version after refresh.

JavaScript syntax and Git whitespace checks passed. The popup's element references and automatic/manual settings were checked with simulated controls. Review corrections covered browser-generated insertion events, alert precedence and binding receipts to the current unique composer.

These are offline extension checks. They are not live Brave or ChatGPT results and do not establish a completed NEX development cycle.

## Earlier v0.6.2 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **200 tests passed; 0 failed; 0 skipped**. The preserved v0.6.2 archive contains that run. Syntax checks for all four scripts, popup element references, manifest version consistency and Git whitespace checks passed.

The combined background/content suite now has 45 cases. New cases cover five-action and six-action reply toolbars, playback before and after arming, a middle icon drawn with an SVG rectangle, stopping playback without stopping the monitor, and two consecutive automatic cycles across playback changes. They also reject playback as a send receipt, retain a reply during competing-control focus, follow trusted attachment-only messages sent by click or Enter, preserve genuine composer Stop, and reject changed stable toolbar edges. The existing duplicate, draft, warning, hidden-page and final-send controls still pass.

Before adding the final five-action case, the same 44-case combined harness was run against the exact v0.6.1 `content.js` extracted from the preserved ZIP and substituted in memory. It produced **34 passes and 10 failures**; all 31 pre-existing cases still passed. The failures expose the new regression cases rather than a general fixture mismatch. That comparison did not modify the archived build. The corrected combined suite and full suite then passed.

The additional background tests reject page code v0.6.1 when paired with v0.6.2 and confirm that both new focus states hold without consuming the initial reply. These remain offline results; a real automatic send in the installed browser has not been observed.

## v0.6.3 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **217 tests passed; 0 failed; 0 skipped**. The preserved v0.6.3 archive's `verification/offline-tests.tap` contains that executed full run. All four JavaScript files passed syntax checks; popup references, manifest version and Git whitespace checks passed.

The combined background/content suite now has 59 cases. Added coverage includes unfamiliar screenshot preview markup with a real enabled Send; hide/show after observed generation; empty Enter; initial composer and toolbar remounts with the same original key; a consumed key never revived by later redraws; a pending submission unable to reuse an old toolbar; missed send events recovered through actual generation; generation without a new completed reply remaining blocked; strict handling of the newest unmatched toolbar; and six-to-five-to-six action changes across distinct observed replies.

Before the final two remount cases were added, the same 57-case combined harness loaded the exact v0.6.2 `content.js` from the preserved ZIP in memory. It produced **46 passes and 11 failures**. All 45 prior cases passed; eleven new cases exposed the older failures, and one added duplicate-prevention control passed both versions. A timing assertion in the existing playback-stop case was then relaxed to permit the explicit 120-to-123-second settling window. The old comparison was not repeated for that relaxation.

Two final regressions verify immediate composer replacement between manual Send and genuine generation, and toolbar replacement after durable send authorization. The former recovers only from the real generation and a new reply; the latter makes zero clicks, retains the consumed initial key, pauses, and cannot replay. The full 217-case run includes both.

New compatibility coverage rejects stale page code v0.6.2. The new reconnecting/tracking states hold without reserving a reply. Structural observation also wakes on control visibility and text-node mutations, but reads only the existing bounded control inspection; mutation message text is not collected.

Those tests established the correction in a simulated browser. The subsequent installed report now shows v0.6.3 reaching draft insertion and authorization, then blocking before Send. It still does not establish a successful automatic submission.

## v0.6.4 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **241 tests passed; 0 failed; 0 skipped**. The [original full TAP report](verification/v0.6.4-offline-tests.tap) is retained both in this repository and in the v0.6.4 archive. All four JavaScript files passed syntax checks; popup element references, version consistency and Git whitespace checks passed.

The combined background/content suite has 80 cases. Its new realistic layout and remount scenarios cover the current Send replacing its predecessor; the same toolbar moving above an expanded composer or above the viewport, both after insertion and after authorization; and exactly one further continuation after another completed reply. Negative cases reject replaced or changed frozen controls, a newer row, a replaced input, missing/disabled/multiple Send controls, edited drafts, attachments, hidden or unfocused pages, generation, warnings, changed routes and Stop. Diagnostic assertions check the specific final reason. Structural blockers retain the consumed key, pause with zero clicks and cannot replay at a later check.

Before adding the new diagnostic assertions, the same 80-case combined harness loaded the exact v0.6.3 `content.js` from the preserved ZIP in memory. It produced **74 passes and 6 failures**. All 59 previous cases passed. Five failures were the repaired Send/layout scenarios; the sixth was a new protection against replacing only a middle toolbar button. The corrected suite passed 80/80, and the final full-suite run includes all diagnostic assertions.

Three additional background checks cover stale page code v0.6.3, retention of an allowlisted final blocker without counting a send, and exclusion of arbitrary page text from the activity log. The older standalone DOM fixture was completed with the browser's standard ancestry-based `contains()` behavior; no behavioral assertions were relaxed.

Independent source review checked the frozen binding, current Send acquisition, next-cycle setup, receipt conditions and unchanged one-use reservation. The tests use simulated browser controls; no live send is inferred from them.

## Source and package identity

The preserved `NEX_Continuity_Bridge_v0.6.4.zip` has SHA-256 `524915d12bea95154b89774deb1157f4abce39ac70b445d56401a0d627375464`. Its original source was pushed at commit `dcea5973f15cd4501c2b2e80ce33b1cac4de308e`. The subsequent documentation commit `9479b39a5ad8cd98266978aaa724cdb28a2a9ca2` recorded the initial user report and added that archive's unchanged TAP output while retaining all runtime bytes. The report is now preserved at `verification/v0.6.4-offline-tests.tap`.

The preserved `NEX_Continuity_Bridge_v0.6.5.zip` has SHA-256 `0fa37132c807c533e959a87eb0f7f62cf1b5f652ce24bb9a3a17dafbe12a9177`. Its 19 files were pushed at commit `fd0ab46ac4672bd3588fceb315ea784ecb92b9cb`. Its original full test report is now retained at `verification/v0.6.5-offline-tests.tap`.

The preserved `NEX_Continuity_Bridge_v0.6.6.zip` has SHA-256 `f03176bc9f48c7e2c1158b9fc8acb2674547bbe457608243fc4126c9476473d4`. Its 21 files were pushed at commit `b2bdc89251050c19c81e4fb89c5e3598ac6d3e45`. Its original full test report is now retained at `verification/v0.6.6-offline-tests.tap`.

The preserved `NEX_Continuity_Bridge_v0.6.7.zip` has SHA-256 `db272ef0617eae435a790663b0112cea43f09b3e9eecbbbfea2e2acc497bb198`. Its 23 files were pushed at commit `fd9b26e499322122ae9fff8f337b54b7ea258c40`. Its full report is retained at `verification/v0.6.7-offline-tests.tap`.

The preserved `NEX_Continuity_Bridge_v0.6.8.zip` has SHA-256 `ff227bbceef7969f2cf7e49b21fe51a8f91ff2b6a6258c21fb580ec2d0ba1396`. Its 26 files were pushed at commit `d31e241a922a32c149def8a4fb82d8825a882583`. Its full report is retained at `verification/v0.6.8-offline-tests.tap`.

The preserved `NEX_Continuity_Bridge_v0.6.9.zip` has SHA-256 `b7c1522a3ab42b6bdf9c73c6ff19ad28a3cb934552350d599ae05cac893baf22`. Its 28 files were pushed at commit `bf2846284c2ebd1f3292c05ab4c79a79aa99fbb3`. Its full report is retained at `verification/v0.6.9-offline-tests.tap`.

The v0.6.15 package contains the source, manifest, popup, prompt policy, tests, protocol audit, this verification record and current and historical test reports. Its manifest, core version, content injection guard and popup header agree on 0.6.15. Earlier ZIP files remain unchanged. The new package checksum is reported alongside the delivered file, so the package need not contain its own recursive checksum.

## Remaining live check

The latest direct inspection was blocked because another Browser session controls the target NEX chat. The newest screenshots confirm installed v0.6.14, two sent/two prepared, 89 checks and an overdue control-focus hold after dialog and hidden-tab entries. They do not identify the exact focused element. No v0.6.15 installation or live send is claimed. The next installed check needs the following observations.

1. Stop an active old monitor, load this candidate and confirm v0.6.15 in the popup. Save unsent work, then refresh the target chat after updating the extension and after any active response finishes. Refreshing loads the updated page script; waiting with an older script does not apply the package.
2. Review any old extension-created continuation left in the input and remove only that draft before re-arming. In the intended NEX conversation, leave a finished reply, its toolbar and the empty composer visible. Close extra chat panels after saving their contents, and wait 12 seconds after typing. Check input should show page code 0.6.15 and one input, plus action counts/categories. A supported extra after Share is shown as optional. Not tracking a toolbar yet is expected before starting. Confirm that the displayed prompt begins with "Continue NEX Phase 0 from the verified checkpoint" and includes standing approval for implementation, Git, deployment and publication, plus the per-cycle usefulness review.
3. Enable automatic sending and select Start automatic continuation. The popup closes automatically and the chat displays a brief confirmation. Keep that tab visible and focused.
4. Observe one send at the first eligible two-minute check, its new response and a later single continuation. Confirm at least a second and third continuation after their respective replies finish, with the bottom followed as each reply streams and after late content growth. Do not manually scroll during the first observation; separately check that a manual wheel pause resumes following after 12 seconds of quiet. Open a document preview, then close it with its close control. Sending must wait while it is open and resume when the same tracked reply and empty composer pass the normal page-focus, quiet and settling checks. A returned document link or passive conversation surface must not strand the due continuation. Escape retains its Stop behaviour and is not the close action for this recovery check. Check input can report the focused item if another control remains active. If a same-document loading signal occurs, Local activity should show its temporary loading state and verified recovery. Record actual times and increasing send counts; do not intentionally reload during this continuity check.
5. Confirm a busy response is not interrupted, an existing draft is not replaced, and Stop monitor prevents another automatic send. Do not infer these results from the offline counts.
6. Assess the receiving workflow separately: the next turn should use current instructions and checkpoint evidence, preserve ownership, complete an eligible step or give a proportionate blocker status, and refine the guidance only when an observed need warrants it. Keep this review distinct from transport checks and NEX scientific credit.

Browser suspension, lost focus, navigation and service limits can interrupt the loop. The extension carries the user's standing development approval. It does not bypass browser or account access controls, wake another owner or manufacture Gate 0 evidence or a recorded decision. Popup Stop prevents future work; it cannot retract a click or message already issued.
