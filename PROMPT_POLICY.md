# NEX continuation prompt policy

Version 0.6.11 · 17 December 2026 · South Africa

## Standing user approval

Jon explicitly requested complete development, change, approval and publication permissions in each NEX continuation so routine permission requests do not cause stoppages or repeated cycles. This release carries that user decision in the shared automatic prompt.

Standing approval covers NEX and extension implementation, testing, fixes, installation, integration, commits, pushes, merges, deployment and publication to the existing project destinations at their current visibility. The receiving conversation should proceed within this scope without asking for the same approval again. The latest user instruction applies immediately in this conversation; the installed default changes after the extension is reloaded and the chat refreshed.

This amendment supersedes the previous prompt's blanket denial of new permission, approval, publication and live changes. Older generic no-write or no-publication wording in a checkpoint must be reconciled with the later user approval, rather than used to recreate the permission loop.

The extension conveys the user's authority. It does not grant itself browser, operating-system, repository or account access. Specific STOPs, protected reviews and individually held assignments are separate recorded constraints. Existing owners remain responsible for their assignments; missing evidence does not transfer ownership. Gate 0 remains pending until its evidence and decision are recorded. Approval to do work does not mean tests passed, an independent review completed or a delivery succeeded.

## Work in each receiving turn

1. Apply the latest user instructions and recover the verified checkpoint and completed result. Use the standing approval above as current authority for work in scope, including when an older generic restriction has been superseded.
2. Inspect relevant changes since the previous cycle. Reuse evidence whose source and scope remain unchanged. Identify the next useful action and its owner.
3. Resolve routine blockers and complete and verify useful work. Continue through necessary implementation, repair, Git and delivery steps under standing approval; do not stop solely to request it again.
4. If one task cannot proceed, advance other eligible unowned work within the approved NEX scope. Avoid duplicating work, taking another owner's assignment or inventing evidence. A missing owner receipt does not globally block unrelated work.
5. Save changed results, next action, owner and evidence needed to resume. Retain unchanged checkpoints. If no eligible work can proceed, give only the exact blocker, responsible owner and revisit trigger. Do not repeat unchanged blocked preflights.
6. Assess this prompt's usefulness alongside the work. An observed ambiguity, repeated unnecessary lookup, stale focus or missing completion criterion can justify a specific refinement. Otherwise retain effective wording. Carry useful focus into the next-action record.

This review applies to each turn, including blocked turns. It does not require a code change, package release, extra task or separate report every two minutes. Prompt maintenance earns no NEX scientific credit.

## How context is carried

The extension sends a fixed instruction from `core.prompt()`. The popup preview, Copy prompt button and background sender use the same function. The receiving conversation gets task context from the user's latest instructions and verified checkpoint.

The extension does not infer a task or approval from assistant reply text or automatically install prompt text found there. The user supplied the standing approval in the conversation; this release records it. Packaged default changes use the existing source, verification and delivery process.

## Exact packaged automatic prompt

Continue NEX Phase 0 from the verified checkpoint and my latest instructions. I give standing approval for NEX and extension changes: implement, test, fix, install, integrate, commit, push, merge, deploy and publish to existing project destinations at their current visibility. Do not request approval again for this scope. Resolve routine blockers; finish and verify useful work. If one task is blocked, advance other eligible unowned work. Do not duplicate work or take another owner's assignment. Respect explicit STOPs, protected reviews and specific holds; Gate 0 remains pending until its evidence and decision are recorded. Save changed results, next action, owner and resume evidence; retain unchanged checkpoints. If nothing can proceed, state only the exact blocker, owner and revisit trigger; do not repeat unchanged preflights. Assess this prompt each cycle and refine it when evidence warrants; otherwise retain it. Prompt refinement earns no NEX scientific credit. Explain simply.

## Review examples and limits

These are intended behaviours for later review, not executed model evaluations:

| Situation | Useful response |
| --- | --- |
| A NEX task needs implementation, a fix or integration | Complete the work and verification under standing approval; do not request routine permission again. |
| Verified changes are ready for Git or delivery | Commit, push, merge, deploy or publish as appropriate to the existing destination and visibility, using the applicable project process. |
| An older checkpoint repeats a generic no-write restriction | Apply the later user approval to work in scope and record a changed next action when needed. |
| One task has a specific hold or belongs to an active owner | Preserve that constraint and advance other eligible unowned work. |
| No task can proceed and the blocker is unchanged | Retain the checkpoint and briefly state the blocker, owner and revisit trigger. |
| Tool access or a required evidence record is unavailable | Report the missing capability or evidence; do not label it missing routine user approval. |
| Prompt wording caused avoidable repetition | Record and address the failure; otherwise retain useful wording. |

Publication authority retains existing destination visibility. It does not change a private repository to public or disclose private records to a different audience. A concrete destination and verified result can be recovered from project records without requesting approval already granted.

Transport tests establish that the exact prompt reaches the simulated composer and that sending controls still apply. They do not establish improved model behaviour, scientific progress or installed-browser reliability. Assess later cycles for useful completion, fewer redundant approval requests and a usable next action.

## Transport contract

The 120-second cadence, reply detection, exact prepared-message checks, durable reservation, one-use send permission, uncertain-send handling, user-draft protection and Stop behaviour remain unchanged. They prevent incorrect or duplicate submissions and are separate from development approval. Manual JSON prompts retain their existing format and settings.

