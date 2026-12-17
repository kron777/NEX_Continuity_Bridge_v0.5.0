# NEX Continuity Bridge v0.6.4 verification

Date: 17 December 2026 (South Africa).

## Latest installed report

After the supplied screenshot showed v0.6.4 installed, a continuation prompt reached the conversation. The user then reported that the extension appeared to be working. This is an initial user-reported live success, superseding the earlier status that no successful send had been reported.

The report does not include an independent capture of the Send click, consecutive-cycle activity counters or a live Stop check. Those observations remain outstanding. The source and offline evidence below retain their original scope; no claim of universal browser compatibility or a completed autonomous NEX development cycle follows from this report.

## Current correction after the prepared prompt was not sent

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

`node --test --test-reporter=tap tests/*.test.cjs`: **241 tests passed; 0 failed; 0 skipped**. The [original full TAP report](verification/offline-tests.tap) is retained both in this repository and in the v0.6.4 archive. All four JavaScript files passed syntax checks; popup element references, version consistency and Git whitespace checks passed.

The combined background/content suite has 80 cases. Its new realistic layout and remount scenarios cover the current Send replacing its predecessor; the same toolbar moving above an expanded composer or above the viewport, both after insertion and after authorization; and exactly one further continuation after another completed reply. Negative cases reject replaced or changed frozen controls, a newer row, a replaced input, missing/disabled/multiple Send controls, edited drafts, attachments, hidden or unfocused pages, generation, warnings, changed routes and Stop. Diagnostic assertions check the specific final reason. Structural blockers retain the consumed key, pause with zero clicks and cannot replay at a later check.

Before adding the new diagnostic assertions, the same 80-case combined harness loaded the exact v0.6.3 `content.js` from the preserved ZIP in memory. It produced **74 passes and 6 failures**. All 59 previous cases passed. Five failures were the repaired Send/layout scenarios; the sixth was a new protection against replacing only a middle toolbar button. The corrected suite passed 80/80, and the final full-suite run includes all diagnostic assertions.

Three additional background checks cover stale page code v0.6.3, retention of an allowlisted final blocker without counting a send, and exclusion of arbitrary page text from the activity log. The older standalone DOM fixture was completed with the browser's standard ancestry-based `contains()` behavior; no behavioral assertions were relaxed.

Independent source review checked the frozen binding, current Send acquisition, next-cycle setup, receipt conditions and unchanged one-use reservation. The tests use simulated browser controls; no live send is inferred from them.

## Source and package identity

The preserved `NEX_Continuity_Bridge_v0.6.4.zip` has SHA-256 `524915d12bea95154b89774deb1157f4abce39ac70b445d56401a0d627375464`. Its original source was pushed at commit `dcea5973f15cd4501c2b2e80ce33b1cac4de308e`. Before this documentation update, all 16 local source, asset, documentation and test files matched that package byte for byte. The TAP report added to the repository is copied unchanged from that same archive.

This update records the subsequent installed-user report and retains the original test output. Runtime code, manifest version, assets and test cases remain the tested v0.6.4 bytes. The original ZIP remains unchanged; its documentation predates the live-success report above.

## Remaining live check

During the earlier investigation, the first connected-browser attempt timed out. Later attempts connected successfully to Brave, but its URL security policy blocked access to the extensions-management page and another browser session controlled the target NEX chat. Installation was performed by the user. The initial v0.6.4 success report is recorded above; a complete independently recorded live check still needs the following observations.

1. Stop the old monitor, load this candidate and confirm v0.6.4 in the popup. Save unsent work, then refresh the target chat after updating the extension and after any active response finishes.
2. Review any old extension-created continuation left in the input and remove only that draft before re-arming. In the intended NEX conversation, leave a finished reply, its toolbar and the empty composer visible. Close extra chat panels, including a diagnostic Question card after saving its contents, and wait 12 seconds after typing. Check input should show page code 0.6.4 and one input.
3. Enable automatic sending and select Start automatic continuation. The popup closes automatically and the chat displays a brief confirmation. Keep that tab visible and focused.
4. Observe one send at the first eligible two-minute check, its new response and a later single continuation. Confirm actual times and send counts in Local activity.
5. Confirm a busy response is not interrupted, an existing draft is not replaced, and Stop monitor prevents another automatic send. Do not infer these results from the offline counts.

Browser suspension, lost focus, navigation and service limits can interrupt the loop. The extension does not bypass approvals, change NEX permissions, wake Codex or grant Gate 0 approval. Popup Stop prevents future work; it cannot retract a click or message already issued.
