# NEX Continuity Bridge v0.6.1 verification

Date: 17 December 2026 (South Africa).

## Correction after the v0.6.0 installation report

An empty rich-text paragraph can have rendered `innerText = "\n"` while its actual `textContent` is empty. Version 0.6.0 treated that display line break as a draft, skipped toolbar recognition and then reported a missing message ID. The exact failure was reproduced with one input, one visible toolbar and no turn ID in the existing test harness. Version 0.6.1 uses actual composer text for draft presence, while retaining separate exact-text verification for insertion. Actual whitespace and attachments remain protected.

Arming now reports recent typing and existing drafts directly. It checks that the popup/background and page script versions match; stale page code receives explicit refresh guidance. Check input also displays the page code version.

The supplied live diagnostic showed one recognised toolbar, no turn ID, active generation and two inputs. A diagnostic Question card accounted for the second input. The generation and multiple-input protections remain. This screenshot does not establish that the reproduced newline defect caused the original installed-browser failure.

## Finding and change

The v0.5.0 source at `3af560a6722190afde2da20c26b7803d645bb038` already checks every 120,000 milliseconds. It only prepares drafts or reminders and has no automatic-send option. The supplied browser screenshots show reminders-only operation with drafts locked. The installed version was not independently read.

The v0.6.0 candidate adds an explicit automatic-continuation option. Start applies to one selected conversation. The first eligible check may continue from its finished baseline; each later completed reply may be used once. A running response is allowed to finish. Manual draft and reminder modes remain available, and existing settings do not silently gain automatic sending.

Before clicking the visible Send control, the extension verifies the exact prompt, composer, current conversation and reply, and records one durable send authorization. A successful receipt requires a visible generation control and the current composer clearing, without a conflicting alert. Unknown outcomes pause and retain the reservation.

## Executed verification

`node --test tests/*.test.cjs`: **183 tests passed; 0 failed; 0 skipped**.

- 115 retained checks for the existing timer, reply detectors, drafts, identity, inputs, warnings, persistence and Stop behaviour.
- 26 additional background/core checks for automatic start, timing, one-use authorization, duplicate suppression, interrupted writes and recovery.
- 31 combined background/content checks using the actual extension scripts with simulated browser controls. These include two consecutive automatic cycles with native message IDs, feedback pairs and unlabelled reply toolbars; contenteditable insertion events; manual mode; Stop; existing drafts and attachments; errors; and uncertain or ambiguous send receipts.
- Nine added regressions cover empty rich text, real whitespace, recent typing, attachments, active generation and a second input. The combined contenteditable-cycle check also now includes a rendered newline when empty.
- Two added compatibility checks reject missing or stale page versions and allow a matching version after refresh.

JavaScript syntax and Git whitespace checks passed. The popup's element references and automatic/manual settings were checked with simulated controls. Review corrections covered browser-generated insertion events, alert precedence and binding receipts to the current unique composer.

These are offline extension checks. They are not live Brave or ChatGPT results and do not establish a completed NEX development cycle.

## Remaining live check

The first connected-browser attempt timed out. A retry connected successfully to Brave. Its URL security policy blocked access to the extensions-management page, and the target NEX chat was already controlled by another browser session. No alternate route was used to bypass those limits. The candidate has not been installed or armed on the user's machine by this session.

1. Load this candidate and confirm v0.6.1 in the popup. Refresh the target chat after updating the extension and after any active response finishes.
2. In the intended NEX conversation, leave a finished reply, its toolbar and the empty composer visible. Close extra chat panels, including a diagnostic Question card after saving any contents, and wait 12 seconds after typing. Check input should show page code 0.6.1 and one input.
3. Enable automatic sending, select Start automatic continuation and close the popup. Keep that tab visible and focused.
4. Observe one send at the first eligible two-minute check, its new response and a later single continuation. Confirm actual times and send counts in Local activity.
5. Confirm a busy response is not interrupted, an existing draft is not replaced, and Stop monitor prevents another automatic send. Do not infer these results from the offline counts.

Browser suspension, lost focus, navigation and service limits can interrupt the loop. The extension does not bypass approvals, change NEX permissions, wake Codex or grant Gate 0 approval. Popup Stop prevents future work; it cannot retract a click or message already issued.
