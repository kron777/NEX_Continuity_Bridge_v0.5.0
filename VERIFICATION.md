# NEX Continuity Bridge v0.6.2 verification

Date: 17 December 2026 (South Africa).

## Current correction after the installed v0.6.1 report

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

## v0.6.2 verification

`node --test --test-reporter=tap tests/*.test.cjs`: **200 tests passed; 0 failed; 0 skipped**. The packaged `verification/offline-tests.tap` contains the final run. Syntax checks for all four scripts, popup element references, manifest version consistency and Git whitespace checks passed.

The combined background/content suite now has 45 cases. New cases cover five-action and six-action reply toolbars, playback before and after arming, a middle icon drawn with an SVG rectangle, stopping playback without stopping the monitor, and two consecutive automatic cycles across playback changes. They also reject playback as a send receipt, retain a reply during competing-control focus, follow trusted attachment-only messages sent by click or Enter, preserve genuine composer Stop, and reject changed stable toolbar edges. The existing duplicate, draft, warning, hidden-page and final-send controls still pass.

Before adding the final five-action case, the same 44-case combined harness was run against the exact v0.6.1 `content.js` extracted from the preserved ZIP and substituted in memory. It produced **34 passes and 10 failures**; all 31 pre-existing cases still passed. The failures expose the new regression cases rather than a general fixture mismatch. That comparison did not modify the archived build. The corrected combined suite and full suite then passed.

The additional background tests reject page code v0.6.1 when paired with v0.6.2 and confirm that both new focus states hold without consuming the initial reply. These remain offline results; a real automatic send in the installed browser has not been observed.

## Remaining live check

The first connected-browser attempt timed out. Later attempts connected successfully to Brave. Its URL security policy blocked access to the extensions-management page, and the target NEX chat remains controlled by another browser session. No alternate route was used to bypass those limits. The user's screenshots confirm v0.6.1 installation and arming, but this session has not installed or run v0.6.2 on that machine.

1. Load this candidate and confirm v0.6.2 in the popup. Refresh the target chat after updating the extension and after any active response finishes.
2. In the intended NEX conversation, leave a finished reply, its toolbar and the empty composer visible. Close extra chat panels, including a diagnostic Question card after saving any contents, and wait 12 seconds after typing. Check input should show page code 0.6.2 and one input.
3. Enable automatic sending and select Start automatic continuation. The popup closes automatically and the chat displays a brief confirmation. Keep that tab visible and focused.
4. Observe one send at the first eligible two-minute check, its new response and a later single continuation. Confirm actual times and send counts in Local activity.
5. Confirm a busy response is not interrupted, an existing draft is not replaced, and Stop monitor prevents another automatic send. Do not infer these results from the offline counts.

Browser suspension, lost focus, navigation and service limits can interrupt the loop. The extension does not bypass approvals, change NEX permissions, wake Codex or grant Gate 0 approval. Popup Stop prevents future work; it cannot retract a click or message already issued.
