![NEX Continuity Bridge](assets/bridge.svg)

# NEX Continuity Bridge · v0.6.16

A Brave extension that keeps one selected **NEX Phase 0** conversation moving. It checks roughly every **120 seconds** and can automatically prepare and send the next continuation after a reply finishes. The original draft and reminder modes remain available.

**Status · 18 December 2026:** v0.6.16 repairs a reproduced false-warning boundary: an alert wrapper can include quoted message, draft or hidden text. The detector now reads bounded visible interface text and preserves real warnings beside excluded content. **478/478 offline tests pass**, with **20/20 independent guard probes**. Existing warning pauses and Stop remain in force until an explicit restart passes fresh checks. The supplied v0.6.15 screenshot does not establish the original trigger; installed v0.6.16 recovery remains unverified. See [the evidence record](VERIFICATION.md).

**[Current source ZIP](https://github.com/kron777/NEX_Continuity_Bridge_v0.5.0/archive/refs/heads/auto-continuation-120s-v0.6.0.zip)** · [Install](#install-in-brave) · [Automatic continuation](#automatic-continuation) · [Manual modes](#manual-draft-and-reminder-modes) · [Troubleshooting](#troubleshooting) · [Tests](#tests-and-verification)

> **Choose how this chat continues.** Enable **Automatically send the next continuation** to send the displayed prompt automatically. Leave it off to review and send each draft yourself. Automatic mode waits while a reply is running and does not start overlapping requests.

## What v0.6.16 fixes

The latest supplied screenshots show **v0.6.15**, **PAUSED · Conversation full · save a checkpoint**, and **two sent / two prepared**. That headline is a saved monitor state. A warning pause stays in place even if the warning later disappears; it does not prove the chat is currently full.

A source defect was reproduced separately. The old reader selected interface alerts but read each container's entire text, including any message, draft or hidden descendants. The new reader excludes recognised message containers and editable fields before inspecting their text or children. It retains genuine warning text beside those elements, including inside the composer outside its editor. Hidden content, display-contents layouts and unavailable or oversized structures have explicit controls. Inspection, reply observation and send confirmation use the same bounded result.

**Recovery for an existing HOLD:** finish the current reply, keep any personal draft safe, then use **Check input** and **Start automatic continuation** when the composer is clear and there is no current service warning. Start performs the current warning, version, completed-reply and draft checks again. Close the popup to restore page focus. A real warning still blocks startup. The repair never clears a prior warning or Stop automatically, and it never retries an uncertain send.

**Evidence:** all 30 new alert-boundary cases pass. The same fixtures on unchanged v0.6.15 give 5 passes and 25 failures, including new privacy and diagnostic expectations; these are not 25 observed live incidents. An independent audit passes 20 guard cases with zero aggregate alert-text or private-text reads. The full release suite passes 478 tests, including rejection of stale v0.6.15 page code. These run actual scripts with simulated UI, time and transport.

**Installed check:** the existing Web extension-maintenance owner retains this check and PR #1 remains draft. The target Brave tab is controlled by another Browser session, so no live alert inspection, installation or successful recovery is claimed. Keep continuation replies plain text and keep document displays closed, as instructed. The 120-second cadence, exact standing prompt, permissions, background policy and Gate 0 pending are unchanged.

## Retained v0.6.15 focus and document-return repair

The installed v0.6.14 screenshots show two sent prompts, 89 checks and an overdue continuation, with **Dialog open**, **Chat tab is hidden**, then **Another control has focus**. The user's suggestion that a document preview could trigger this was reproduced: closing a preview can return focus to its link or an ordinary conversation container, which the old classifier treated as a competing control indefinitely.

The repair recognises passive surfaces in the selected conversation, known saved-file/Page links, and the exact opener observed through a preview or tab return. It does not activate a document or dismiss a preview. An open preview, menu, editing field, draft or running reply still waits. A deferred focusout check also notices focus returning to the page body without waiting for another polling interval. Recovery keeps the original due time and passes the normal quiet-period and reply-completion checks.

**Check input** reports the focused item's category, tag, role and location. It does not expose document names, labels, URLs, input values or conversation text. The popup headline remains the last sampled monitor status; opening the popup can itself remove page focus.

All **35 new integrated cases pass**, including sends **2 → 3 → 4** across completed replies, native and ARIA previews, toolbar and native-ID layouts, tab return, focusout recovery and protected draft/Stop cases. The same fixtures on unchanged v0.6.14 produce **19 passes and 16 failures**; those include new diagnostic and guard expectations, not 16 observed live incidents. Four popup diagnostic checks also pass. Independent review reproduces three recovery failures on v0.6.14, verifies their correction, and verifies four active-control/dialog guards. These run actual scripts with simulated browser UI and transport; the installed Brave check remains separate.

## Retained v0.6.14 streaming and connection fixes

The earlier follower could discard the last text updates inside its one-second throttle. It also missed content that grew without a DOM mutation and had no wake-up when the pause after manual scrolling expired. The new follower coalesces visual updates at 250 milliseconds, schedules a final check, and observes content size changes. It follows eligible conversation ancestors through nested panes and the document scroll root, and retains the previously identified content wrapper when a reply toolbar is replaced during streaming.

Following respects the existing focus, visibility, draft, attachment, typing, dialog, composition and Stop checks. It observes only the selected conversation, does not click or focus controls, and does not treat reaching the bottom as evidence that generation has finished. The ordinary reply-settling and two-minute due-time checks still decide whether a continuation may be sent.

A separate connection correction treats a missing or empty committed tab URL **during loading** as unresolved metadata. It waits for the original conversation, document, monitor and page version to be proved after loading completes. Known different destinations, replaced documents and uncertain sends still pause. The latest screenshot's conversation-change message does not establish which browser event caused it; this fixes a reproduced candidate mechanism rather than claiming a live diagnosis.

All **32 focused cases pass**, including successive automatic continuations, streaming bursts, resize-only growth, quiet-period recovery, nested/document panes, detached toolbars and guarded connection recovery. The unchanged v0.6.13 scripts fail **15 of those 32 cases**. The full suite passes **407/407**. These execute the actual scripts with simulated browser UI and transport; the installed Brave check remains outstanding.

## Retained v0.6.13 scrolling correction

Version 0.6.12 introduced scrolling after a confirmed send and before scheduled checks. It looked for message identifiers even though the extension also supports conversations that expose only reply toolbars. In that layout, a long reply could stay below the fixed input box and prevent the next continuation.

Scrolling now reuses the reply controls already tracked by the monitor to locate the conversation scrollpane. It can follow two successive long replies without changing the two-minute deadline or treating scrolling as proof that a reply has finished. It still requires one visible main conversation, one connected empty input, the selected route and page focus. Typing, a draft, a dialog, Stop and ambiguous controls retain their protections. Only an ancestor of the tracked reply is scrolled; sidebars are excluded. A failed scrolling operation cannot interrupt reply observation or replace a verified send receipt.

The focused comparison reproduced four failures on v0.6.12: two toolbar-only layouts, scrolling over an unsent draft, and losing a successful send count after a scroll exception. The repaired version passes all nine focused checks and the full 374-case suite. These use simulated browser geometry; live Brave verification remains a separate check.

## Retained v0.6.11 standing approval

Every automatic prompt now carries standing approval to **implement, test, fix, install, integrate, commit, push, merge, deploy and publish** NEX and extension changes to existing project destinations at their current visibility. It explicitly says not to request that approval again for work in scope. This records Jon's latest instruction and supersedes older generic no-write or no-publication language.

The receiving conversation should resolve routine blockers, finish and verify useful work, and advance other eligible unowned work if one task cannot proceed. Existing owners, specific holds, STOPs and protected reviews remain distinct from routine permission. Gate 0 requires its evidence and decision to be recorded; development approval does not fabricate a completed review or successful test.

The [prompt policy](PROMPT_POLICY.md) contains the exact **994-character** instruction and the standing-approval scope. Preview, Copy prompt and automatic sending use the same function. The latest user instruction applies immediately in the current conversation; the packaged default changes after installation and chat refresh. Browser/account access and extension transport controls are unchanged.

## Retained v0.6.10 prompt improvements

Continuations use the latest user direction, verified checkpoint and changed evidence. They retain unchanged checkpoints, avoid duplicating owned work and give a concise blocker/owner/revisit status when no eligible work remains. Each cycle assesses prompt usefulness and makes an evidence-backed refinement only when warranted. Prompt maintenance earns no NEX scientific credit. Version 0.6.11 adds the current standing approval to this workflow.

## Retained v0.6.9 correction

Reply toolbars can contain an extra control between Share and More. Version 0.6.8 assumed Share was always second-last, so it could reject this layout during startup or after a successful continuation. The new detector finds positively identified Copy, Share and More by their actions. It requires unique anchors in the expected order within one coherent group and allows unclassified optional controls only between Share and More. It does not guess those controls' meanings or click them.

The exact prepared reply remains bound to its full button order, count, parents, group and composer. Its frozen artwork signature now includes the actual Share button and the optional controls, so a post-authorization change blocks sending. Unknown actions in the main Copy-to-Share region, duplicate anchors, contradictory metadata and ungrouped unsupported layouts still wait.

A recognised primary action is also no longer rejected merely because its tooltip adds an unfamiliar description or shortcut. Known contradictions and ambiguous primary names remain blocked. Startup errors now retain a safe reason and provide specific toolbar/composer guidance. Check input labels the supported extra slot as **optional** without exposing its raw label.

## Retained v0.6.8 correction

The latest supplied log reports **Waiting for verified reply completion · Latest reply controls do not match** after the countdown. That condition occurs before a draft is prepared or Send is authorised. The shared prompt and message protocol are consistent; the page detector rejects the new toolbar.

Earlier code compared the raw SVG artwork of the first two and last two buttons with the original reply. A six-button toolbar with separate feedback buttons could therefore reject a five-button toolbar with combined feedback. Copy success marks, selected feedback and equivalent icons rendered differently also reproduced the stall. The older six-to-five test forced identical edge artwork and missed the natural transition.

This version separates **recognising a new reply's action family** from **binding the exact reply before Send**. Known Copy/Copied, feedback, audio, Share and More labels are classified consistently. A coherent grouped toolbar can change its feedback arrangement while preserving the Copy/Share/More anchors. Unlabelled anchors still require exact artwork; ungrouped layouts retain the prior strict comparison. Unknown or conflicting labelled controls wait instead of being accepted.

The final send still checks exact connected controls, parents, artwork signature, action identities and composer. It also checks the toolbar group and its parent. Generation, one new latest reply, settling, one-use permission, Stop and uncertain-send protections remain. **Check input** now reports baseline/latest action counts, known action categories and the specific comparison outcome without collecting reply text, draft text, raw labels or SVG markup.

## Retained v0.6.7 correction

Opening a normal dialog now temporarily blocks sending while retaining the reply already being watched. Closing it rechecks the original reply and restarts its settling period. The existing two-minute deadline and one-use reply history remain intact, so a due continuation can resume without another manual prompt or a new monitor.

The correction preserves the exact reply controls needed to recover when only the input is redrawn. It also retains the evidence that a previous reply finished, so a genuinely subsequent generation can be tracked separately. Explicit warnings, Stop, changed conversations, ambiguous replies and uncertain sends retain their existing protections. A dialog that interrupts a reserved send does not cause an automatic retry.

## Retained v0.6.6 correction

A browser loading signal used to stop the monitor permanently, even when the same conversation and page were still active. A scheduled check that happened during loading did the same. Returning to a completed page did not restore the continuation cycle.

The monitor now waits through loading without filling or sending. Once loading finishes, it verifies that the original page is still connected and armed for the same conversation. It then continues tracking that reply with its existing two-minute deadline and duplicate-prevention history. An overdue continuation can resume when the reply and composer are ready.

A real page replacement, navigation to another conversation, Stop, or an uncertain send still requires review. Automatic recovery never starts a new monitor or assigns an old reply a fresh identity. Local activity distinguishes loading, a verified return to the same page, an actual page unload, a replaced page and a lost connection.

## Retained v0.6.5 corrections

A check blocked by the open popup previously started another full two-minute wait. Returning to the conversation did not trigger a retry. Repeated focus holds could therefore leave the input empty even after an earlier automatic send had worked.

Version 0.6.5 keeps the continuation's due time separately from its last check. If it is already due, returning focus, finishing a reply or clearing an input can resume it after the normal quiet and reply-settling checks. It still waits for the selected conversation to be visible and focused, and it never sends before the 120-second due time.

Later replies are also tracked when another generation starts before the preceding completed reply was sampled. If a completed reply survives an input redraw, the extension can reconnect only to that same reply and the same composer before reserving a send. Replaced reply controls, ambiguous extra replies, existing drafts and a changed composer remain blocked.

The popup shows **Continuation due · resumes when ready** for a temporary overdue hold. Its counter now says **sent · prepared**: prepared is a cumulative count that includes prompts already sent, not a count of drafts still waiting in the input.

## Retained v0.6.4 corrections

The earlier installed v0.6.3 report showed the continuation in the input and an enabled Send button, followed by **Send blocked** in Local activity. Its **Sending continuation** entry recorded authorization, not a successful click.

Two source defects reproduce that sequence. The page can replace the Send button while preparing the prompt, and expanding the input can move the previously verified reply toolbar outside the detector's discovery area. Version 0.6.4 reacquires the current unique enabled Send in the same verified composer. It also freezes the original reply controls before insertion and checks their identity independently of vertical layout changes. Replaced reply controls, a newer reply, changed text, a different composer, lost focus and other existing guards still block sending.

The next reply is tracked from that same verified anchor. Local activity gives the specific final blocker, and the authorization entry says **Send authorised · final checks**. A send is counted only after generation starts and the composer clears. The earlier screenshot cannot establish which of the reproduced defects occurred on the installed page. The subsequent v0.6.4 successful send and repeat-continuation stall are recorded in the verification section below.

## Retained v0.6.3 corrections

The installed v0.6.2 activity log showed automatic mode reaching **Waiting for your next message** after focus returned. Its first-reply reference could become unusable after a screenshot submission, a brief hidden-tab event or a redraw of the input or toolbar.

Version 0.6.3 keeps the initial continuation pending independently of those temporary page elements. Before its first attempt it can reconnect to a stable finished reply using the original one-use identity. A known submission still has to produce observed generation and a new completed reply; the previous reply cannot be reused while that submission is pending. An empty Enter no longer discards the starting point. A trusted manual Send can start observation without depending on the attachment preview's particular markup.

Generation already observed is retained across temporary tab hiding. Sending still requires the selected chat to be visible and focused. Automatic mode now reports **Reconnecting to the finished reply** or a specific missing-evidence reason instead of asking for another manual message.

## Retained v0.6.2 corrections

The previous build could confuse a reply's read-aloud Stop button with generation, lose its reply match when the playback icon changed, and consume an attempt when focus remained on a reply control. Version 0.6.2 separates generation from audio playback, matches stable toolbar controls, and keeps competing-control focus as a temporary hold before reserving a reply. It also follows a trusted manual message containing only an attachment through generation and reply completion; it never sends an existing attachment automatically.

Starting automatic continuation now closes the popup, so the popup does not keep keyboard focus away from the chat. The popup reports hidden tabs, missing page focus and another focused control separately. Reopening the popup offers **Close popup · keep running**.

## Retained v0.6.1 correction

An empty rich-text input can render as a line break. Version 0.6.0 could mistake that for a draft and report an unrelated missing-message-ID error. Version 0.6.1 distinguishes empty formatting from actual text, reports drafts and recent typing directly, and checks that the popup and page code versions match. Refresh the ChatGPT tab after reloading the extension.

## Install in Brave

1. Download the ZIP above and extract it to a folder you intend to keep.
2. Open `brave://extensions`. If you are upgrading, stop the previous monitor and disable the old copy first.
3. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing [manifest.json](manifest.json). If you replaced files in an existing unpacked installation, use its **Reload** button.
4. Pin the **N** icon. Save any unsent work, then refresh the ChatGPT tab once so it loads the updated extension code.
5. Open the extension and confirm that its header says **v0.6.16** and **Check input** reports page code **0.6.16** before starting it again. If the old version left its continuation in the input, review it and remove only that extension-created draft before re-arming; keep any other unsent work.

No build step, API key, desktop helper or external server is required. Keep the computer and browser running and the selected ChatGPT tab visible and focused. Browser sleep, suspension and timer throttling can delay a check.

## Automatic continuation

Open an existing conversation with a finished reply and an empty input. Keep the row of buttons beneath the latest reply in view and close extra chat panels.

| Setting | What to choose |
| --- | --- |
| Task ID | Identifies the monitored NEX task, such as `E-04`. Use `G-0` when unknown. |
| Direction | Applies to the manual JSON prompt: **Continue** for the next step or **Review** to examine the result. |
| Result | Applies to the manual JSON prompt: keep **? Open** until there is evidence for Pass or Fail. |
| Automatically send the next continuation | Enable to prepare and send the displayed continuation automatically. |
| Prepare a draft after a fresh reply | Automatic mode keeps this enabled because sending starts with preparing the prompt. |

Automatic sending is selected for a new installation. Existing saved settings retain manual sending until you select the new option.

Review the plain-language prompt preview, then choose **Start automatic continuation**. The popup closes and a short message in the chat confirms the start. Keep the chat focused. The first continuation is due at the first eligible **120-second** check. You do not need to send an initial message yourself. After that, each new completed reply can produce one continuation on a later check.

The interval is a check cadence. A reply that takes longer than two minutes is allowed to finish before another continuation is sent. A temporary hold keeps an already-due continuation available. A return to a ready chat wakes it after any remaining 12-second input quiet period and 3-second reply-settling period; it does not start another full two-minute wait. The normal timer remains as a fallback. An existing draft, attachment, busy composer or unrecognised reply prevents a new automatic send. The extension pauses if navigation, a service warning or an uncertain send prevents it from establishing the next state.

**Stop monitor** remains available while monitoring or starting. It stops future automatic actions; it does not remove a draft or undo a message already sent. The popup shows **sent** and **prepared** totals. Prepared includes continuations that have already been sent.

The extension recognises interface events and carries the user's standing development approval in the prompt. The receiving conversation applies that approval, verifies its work and records the next useful action. It does not need another routine approval for the listed operations. Specific protected work, owner assignments and truthful Gate 0 evidence remain separate from permission. If no other eligible work can advance, retain the unchanged checkpoint and give a brief blocker/owner/revisit status.

## Manual draft and reminder modes

Turn **Automatically send the next continuation** off to use the original workflow.

| Mode | Settings and behaviour |
| --- | --- |
| Draft | Keep **Prepare a draft after a fresh reply** enabled. A new reply can fill an empty composer with the symbolic JSON prompt. Review it and press Send yourself. |
| Reminder | Turn both options off. A new reply can trigger a notification; the extension does not fill or submit the composer. |

Choose **Arm this chat**, close the popup and send your next message yourself. The current reply is the baseline for detecting a new one. The prompt preview and **Copy JSON** button remain available in manual mode.

## How it recognises a reply

| Mode | Evidence used |
| --- | --- |
| Watching this chat | A message or turn ID with completion controls. |
| Local mode | A tracked send, generation starting and finishing, and a new pair of feedback buttons. |
| Reply toolbar | The same generation sequence followed by one newly appended compatible action row. Known unique Copy/Share/More actions locate their own anchors in a coherent group; optional controls may follow Share. Unlabelled/insufficient-semantic layouts retain their established strict artwork fallback. Four-control rows require compatible counts and roles. The candidate must settle before its exact controls, actual anchors, optional artwork and group are frozen for Send. |
| Reminders only | The generation control disappearing can prompt manual review. Drafting and automatic sending remain unavailable when stronger reply evidence is missing. |

Automatic mode requires a usable completed-reply detector and rejects a reminders-only start. A matching toolbar establishes an interface transition, not whether an answer is correct. Review the work itself when assessing progress or completion.

Known semantic labels currently use an exact English allowlist. A fully unlabelled grouped row is matched through structure and exact outer artwork, not inferred feedback meaning. The optional slot after a positively identified Share can retain unclassified metadata; main-action ambiguities, duplicates and known contradictions remain a diagnostic hold. The [protocol audit](PROTOCOL.md) details the separate message identities, reservations and receipts.

## Troubleshooting

- **Posting stops after viewing a document?** v0.6.15 recognises focus restored to a passive conversation surface, a known saved-file/Page link, or the same opener observed through the preview. Close the preview using its close control and return to the chat. An already-due continuation resumes after the existing quiet and reply-settling checks. Escape retains its existing Stop behaviour. A document link merely appearing in a reply is not, by itself, a dialog.
- **Another input or control is active?** Use **Check input** to see the focused item's kind, tag, role and location. An active editing field, menu, sidebar, unknown control or open preview still blocks sending. The headline shows the last sampled state; the open popup can hold page focus while you inspect it. Close the popup to return to the chat.
- **NOT ARMED, but Check input lists valid actions?** Check input only inspects the page. **Not tracking a toolbar yet** means no baseline has been armed. After the current reply finishes, choose **Start automatic continuation**. The open popup's focus note is expected while inspecting; it closes after a successful start so the chat can regain focus.
- **An extra book-shaped or other button follows Share?** v0.6.9 supports an opaque optional slot in this position when the main actions are positively identified in a coherent group. The button's purpose is not inferred. Version 0.6.8's fixed-position rule can reject this arrangement even with a recognised Share.
- **Latest reply controls do not match?** v0.6.8 corrects reproduced Copy/feedback artwork and six-to-five arrangement failures. After updating, confirm both popup and page code versions. **Check input** now shows the baseline/latest action counts and whether the action family matches, an action is unknown, the group is missing, or an outer action could not be matched. These diagnostics describe controls only. A new or unsupported layout can still require inspection.
- **Dialog open, then reply tracking unavailable?** This sequence is corrected in v0.6.7. Update the extension, refresh the finished chat once, and start its monitor again. The old v0.6.6 monitor has already lost its tracking record; simply waiting does not rebuild it. In v0.6.7, an ordinary dialog temporarily blocks sending and closing it rechecks the same tracked reply. Actual warnings still require review.
- **A second reply box is open?** Close any diagnostic Question card or extra chat panel after saving its contents. The extension requires one input and waits for active generation to finish.
- **Countdown expires with no send?** Read the last check's reason. An open popup can take keyboard focus from the chat. Choose **Close popup · keep running**, then return focus to the conversation. An overdue continuation resumes once the chat is ready and its quiet and settling periods finish. The popup shows **Continuation due · resumes when ready** during the hold. Closing the popup keeps the monitor armed.
- **Loading or a connection hold?** Same-page loading is temporary in v0.6.6. Local activity records **Same document verified · monitoring continues** when the original page reconnects. A real page unload, replacement or lost connection has a separate reason. Review any unsent work and restart monitoring only after the intended chat is stable; automatic recovery never silently creates a new monitor.
- **Reply tracking was lost?** The first unused continuation can reconnect when the current reply and composer are stable. Later observed replies can also survive an input redraw if the same composer and exact finished reply controls remain. A submitted message must finish before it can proceed. Local activity records the specific missing evidence; no send is counted merely because the timer ran or a reply was rebound.
- **Listening to a reply?** Read-aloud playback is separate from response generation. A changing playback icon or focus left on a recognised reply-toolbar button does not discard a finished reply. Genuine generation and Stop monitor retain their controls.
- **No continuation yet?** Open **Local activity** to see the actual check times and the current reason for waiting. Choose **Check input** for the editor count, toolbar count, turn ID status and action-family comparison.
- **Only drafts appear?** Confirm that **Automatically send the next continuation** is enabled. Stop the monitor before changing modes, then start it again. An upgrade preserves previous manual settings.
- **Two inputs?** Close the side panel. For an unrecognised input, stop the monitor, choose **Pick input**, click inside the main typing area and start again.
- **Reminders-only detection?** Stop, bring the latest finished reply and its toolbar into view, leave the input empty for 12 seconds, then try again. Automatic mode cannot start with reminders-only evidence. Manual mode and **Copy JSON** remain available.
- **Prompt filled but not sent?** Read the last **Local activity** entry. **Send authorised · final checks** means permission was recorded, not that a click occurred. A blocked send now names the final reason, such as changed reply controls, a replaced input, missing Send or lost focus. Keep the popup closed while the monitor runs.
- **Send blocked?** The final check stopped before a click. The prepared draft is retained and the monitor pauses. Review the draft and the stated reason before restarting; a countdown alone does not establish submission.
- **Send unconfirmed?** Inspect both the conversation and composer before choosing **Review uncertain send**. The extension keeps the previous reply reserved and does not automatically retry an uncertain send. This avoids submitting a second copy when the first may already have gone through.
- **Draft unconfirmed?** Inspect the composer before acknowledging the warning. The extension reserves the reply before insertion and does not retry an uncertain write.
- **Changed tabs or chats?** A hidden tab holds automatic sending. Returning to the selected chat can resume a due continuation when its reply evidence is still valid. Reloading or navigating requires starting the monitor again. **Stop monitor** leaves any existing draft in place.
- **A service warning or full conversation?** Resolve the warning or save a checkpoint before starting again. Opening a new chat does not transfer conversation history or files automatically.

## Privacy and permissions

The extension uses access to `https://chatgpt.com/*` to inspect interface controls, prepare prompts and, when selected, submit them through the chat's Send control. It checks for existing input, verifies inserted text and observes visible interface alerts. It does not collect conversation transcripts or send data to an additional external service. Automatically submitted prompts are sent to ChatGPT as ordinary chat messages.

The active tab and conversation path stay in session storage. Local storage holds settings, an activity history, draft and send counts, and up to 50,000 hashed reply keys to prevent repeated attempts. Clearing extension data or changing the extension ID can reset that history. Notifications report monitor events.

## Tests and verification

This branch contains v0.6.16. See [VERIFICATION.md](VERIFICATION.md) for the tested scope, package identity and live status, [PROTOCOL.md](PROTOCOL.md) for the component contract audit, and [PROMPT_POLICY.md](PROMPT_POLICY.md) for the receiving workflow.

With a recent Node.js version, run from the repository root:

```sh
node --test --test-reporter=tap tests/*.test.cjs
```

**Current v0.6.16:** 478/478 offline tests pass; [current TAP](verification/offline-tests.tap), [30 targeted cases](verification/v0.6.16-alert-boundary.tap), [same-fixture v0.6.15 comparison](verification/v0.6.15-alert-comparison.tap), and [independent review](verification/v0.6.16-alert-review/independent-audit.json). The [447-case prior report](verification/v0.6.15-offline-tests.tap) is retained.

**Historical v0.6.15: 447/447 offline checks passed**, including **35 new integrated focus cases**, **four popup diagnostic cases**, and rejection of stale v0.6.14 page code. The [current TAP report](verification/offline-tests.tap), [unchanged v0.6.14 comparison](verification/v0.6.14-focus-comparison.tap), [independent focus audit](verification/v0.6.15-focus-review/focus_protocol_audit.json) and [verification record](VERIFICATION.md) preserve the executed evidence. Background logic, CSS, permissions, polling and the exact standing-approval prompt are unchanged. The [407-case v0.6.14 report](verification/v0.6.14-offline-tests.tap), [374-case v0.6.13 report](verification/v0.6.13-offline-tests.tap) and earlier reports are retained unchanged.

The same 22 new cases against the untouched v0.6.8 runtime produced **10 passes and 12 failures**. These include reproduced startup/continuation failures and new diagnostic/protection requirements; they are not 12 independently observed live incidents. The [comparison report](verification/v0.6.8-optional-regressions.tap), [original v0.6.8 full report](verification/v0.6.8-offline-tests.tap) and earlier evidence are retained.

**Current installed evidence:** the new screenshots show popup v0.6.15 and the saved conversation-length pause after two sends. They do not show the page-script version or identify the triggering alert. The target tab remains controlled by another Browser session. PR #1 remains draft pending its existing installed-browser check; installed v0.6.16 success and NEX scientific improvement are not claimed.

A complete live check must observe matching popup/page code v0.6.16, the current warning and composer state, successive automatic continuations, no repeat submission for the same reply, preserved drafts, streaming bottom-following and a working Stop. Keep document displays closed. The earlier document-return scenarios remain offline evidence only under the latest no-display instruction. Actual check and send times should be visible in **Local activity**.

[Reply detection and continuation](content.js) · [Monitor and storage](background.js) · [Prompt and decision rules](core.js) · [Test cases](tests/)
