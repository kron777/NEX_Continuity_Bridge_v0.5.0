![NEX Continuity Bridge — A fresh reply. One draft. You decide.](assets/bridge.svg)

# NEX Continuity Bridge

A Brave extension that prepares the next **NEX Phase 0** prompt in one selected ChatGPT conversation. When you come back to a long-running task, you can review the answer and pick up where you left off without rebuilding the JSON prompt.

**[Download the extension](https://github.com/kron777/NEX_Continuity_Bridge_v0.5.0/archive/refs/heads/main.zip)** · [Install](#install-in-brave) · [First run](#first-run) · [Troubleshooting](#troubleshooting) · [Tests](#tests)

> **You control Send.** The extension can fill an empty composer. It never submits a message, approves work, or decides whether a task is complete.

## Install in Brave

1. Download the ZIP above and extract it to a folder you intend to keep.
2. Open `brave://extensions`. If you're upgrading, stop the previous monitor and disable the old copy first.
3. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing [manifest.json](manifest.json).
4. Pin the **N** icon. Save any unsent work, then refresh the ChatGPT tab once.

No build step, API key, desktop helper or external server is required.

## First run

Open an existing conversation with a finished reply. Keep the row of buttons beneath the reply in view and close extra chat panels.

| Setting | What to choose |
| --- | --- |
| Task ID | The current NEX task, such as `E-04`. Use `G-0` when unknown. |
| Direction | **Continue** for the next step or **Review** to examine the result. |
| Result | **? Open** until you have evidence for Pass or Fail. |
| Prepare a draft | Enable to fill an empty composer. Disable for notifications only. |

Click **Arm this chat** and close the popup. The current reply is the starting point. Send a new message yourself with **Enter** and keep that tab visible and focused. The extension checks roughly every **120 seconds**. Browser sleep and throttling can delay checks.

For a quick test, ask a harmless question in a disposable chat. After the reply finishes, look for one JSON draft. Delete it without sending and wait another check. The same reply should leave the composer empty.

## How it recognises a reply

| Mode | Evidence used |
| --- | --- |
| Watching this chat | A different message or turn ID with completion controls. |
| Local mode | Your send action, generation starting and finishing, and a new pair of feedback buttons. |
| Reply toolbar | The same generation sequence followed by one new row matching the previous reply's first four icons. This works without labelled thumbs or a turn ID. |
| Reminders only | The generation control disappearing can prompt a manual review. Drafts stay locked for that session. |

The last two reply detectors use interface signals. A matching toolbar cannot tell you whether the answer is correct. Review progress, ownership and any stop instructions before continuing. The prompt uses the NEX symbolic JSON format, so the receiving conversation needs that context.

## Troubleshooting

- **No draft yet?** Open **Local activity** to see the actual check times. Choose **Check input** for the editor count, toolbar count and turn ID status.
- **Two inputs?** Close the side panel. For an unrecognised input, stop the monitor, choose **Pick input**, then click inside the main typing area and re-arm.
- **Reminders only?** Stop, bring the latest finished reply and its toolbar into view, leave the input empty for 12 seconds, then re-arm. If detection remains uncertain, use **Copy JSON**.
- **Draft unconfirmed?** Inspect the composer before acknowledging the warning. The extension reserves the reply before insertion and does not retry an uncertain write.
- **Changing tabs or chats?** A hidden tab can cancel local detection. Reloading or navigating requires re-arming. **Stop monitor** leaves any existing draft in place.

## Privacy and permissions

The extension uses access to `https://chatgpt.com/*` to inspect interface controls and prepare drafts. It checks the composer for existing input, verifies inserted text and inspects visible interface alerts. It does not collect conversation transcripts or send data to an external service.

The active tab and conversation path stay in session storage. Local storage holds settings, an activity history, a draft count and up to 50,000 hashed reply keys to prevent repeats. Clearing extension data or changing the extension ID can reset that history. Notifications report monitor events.

## Tests

With a recent Node.js version, run from the repository root.

```sh
node --test tests/*.test.cjs
```

**115 offline checks passed for v0.5.0.** These use simulated browser controls. Live Brave testing confirmed that the extension could arm in reply toolbar mode. A complete live draft and duplicate-prevention check is still outstanding.

[Detection and drafting](content.js) · [Monitor and storage](background.js) · [Prompt and decision rules](core.js) · [Test cases](tests/)
