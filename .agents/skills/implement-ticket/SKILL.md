---
name: implement-ticket
description: >-
  Execute one ticket of a product-task spec.
disable-model-invocation: true
---

# Implement ticket

Execute a single **ticket** of a task, on the already-checked-out feature branch. It runs **once per
session, for one ticket**: a fresh session picks up the ticket, does it, and either commits it or hands off
at a human touchpoint. The ticket is the unit of a run and of a commit — the ticket model, and the
branch/status conventions this skill relies on, are in `.agents/tasks/concepts.md` and
`.agents/tasks/structure.md`.

## Invocation

`/implement-ticket <NN>` — the ticket number is **always required**, and the feature branch is assumed
checked out.

## Step 1 — Load

Resolve the task folder from the branch: `issue-<number>` is `.agents/tasks/<number>-*/`. Read the main `spec.md`, the target ticket's
`tickets/NN-<slug>/spec.md`, `progress.md`, `questions.md`, and `.agents/delegation.md`. If ticket `NN` has
only a `brief.md`, it isn't scoped — tell the developer to scope it with a `to-tickets` run, and stop. An
`inbox.md` with a section whose status is `pending` is a stop too: tell the developer to run
`process-task-inbox` first.

## Step 2 — Check runnable

Read the ticket's `Blocked by` list — the whole runnable test lives there, so check nothing else. Resolve
each entry by kind: a `T<NN>` entry must be checked in `progress.md`; a `Q<NN>` entry must be `resolved` or
`waived` in `questions.md`. If every entry clears, proceed; otherwise report exactly which blockers are open
and stop.

## Step 3 — Execute

Start at the **first unchecked** leaf and work in order, checking each box as it completes — resuming
after a human touchpoint skips the leaves already checked. Stop at the first **unchecked** `[human]` leaf
and hand off (Step 5).

**A style leaf** (the one linking a Figma node) takes the component to the mockup. Work from the mockup through the Figma MCP: `get_design_context` on the
linked node for structure, values and names, plus `get_screenshot`. Map what you see to the repo's
components and theme tokens yourself, with `.agents/rules/design-conventions.md` for the settled layout
questions.

An icon or other visual asset the mockup shows and the spec does not name is a human touchpoint. Do not
pick a stand-in: leave the leaf unchecked and hand off at it (Step 5), naming the asset.

Every style leaf covers **all breakpoints**: the mobile node when the ticket links one, otherwise the
desktop layout adapted the way neighbouring views do. An item that is still with the designer is a
`Blocked by Q<NN>` edge on the ticket and nothing else — the leaf leaves no marker in the code for it.

**A cause you write down is a hypothesis** until a fix or a source confirms it. This holds in a note, a
doc, a code comment and your report. Label it as a hypothesis. When you write that something cannot be
done, cite the source that says so.

## Step 4 — Verify

Run every code-quality check the repo defines (per `.agents/rules/code-quality-local.md`) plus the relevant unit 
tests. Intentional scaffold `TODO`s may keep ESLint red the way the `add-new-page` skill documents — 
say so explicitly rather than chasing green. Then walk the ticket's **acceptance criteria** and confirm each 
agent-checkable one holds, ticking its box once it does. A `(human)` criterion is not yours to judge — it is a touchpoint Step 5 stops for.
Then compare what you built with the main `spec.md`. A **spec deviation** is a touchpoint Step 5 stops for too.
When the ticket's **How to verify** line names a `pnpm dev:preset` alias and a route, open that route on the
dev server through the Playwright MCP, at a desktop and a mobile width, and look at what you built. Save a
screenshot with a relative path under `.playwright-mcp/`, such as `.playwright-mcp/<route>-mobile.png`: the
Playwright MCP refuses a path outside the workspace, the scratchpad included. A defect you can see
is yours to fix before the hand-off; what to probe follows from the leaf. The `(human)` criteria stay the
developer's — this pass is your own check, not their sign-off. When the check is over, stop the dev server
if this run started it. A server that was already running is the developer's and stays up.

## Step 5 — Close

Key the close to whether the ticket has any **human touchpoint** — a `[human]` leaf, a `(human)`
acceptance criterion, a spec deviation, or an asset the spec does not name (Step 3).

A **spec deviation** is work that goes beyond or against the main `spec.md`: its Functional Requirements,
Data & API or UI inventory. The developer rules on every one, so it is a touchpoint even on a ticket that
has no other. The ticket's own `spec.md` is yours to edit until it freezes, and a change there is never a
deviation.

- **No open touchpoint** — no unchecked `[human]` leaf, no asset still to add, no `(human)` criterion the developer has not
  yet confirmed, and no spec deviation the developer has not ruled on → commit (Step 6). Done. A ticket
  with no touchpoint at all lands here on its first run; a ticket whose touchpoints are all `[human]`
  leaves lands here once the last one is checked.
- **An open touchpoint** → stop and hand off. Stop at the first **unchecked** `[human]` leaf or at a style
  leaf waiting on an asset; or, when neither remains but an unconfirmed `(human)` criterion or an unruled spec deviation
  does, after implementing the leaves and **before** committing. Leave the work in the working tree and stop — nothing is
  committed, staged or stashed.

  A bug the developer reports during a hand-off is fixed in the working tree, on top of their own edits,
  which stay as they are. Then Step 4 runs again and the close is keyed again from the top of this step.

  Say what the developer does next, keyed to where the run stopped:

  - **At a `[human]` leaf** → **verify** in the running app and **fix** by hand; then check the leaf's
    box and ask the session to continue — it resumes from the next unchecked leaf (Step 3), never by
    re-invoking the skill.
  - **At a missing asset** → add it to the repo (an icon goes in `src/sprite/icons/`) and ask the
    session to continue — it resumes the style leaf (Step 3).
  - **At the `(human)` criteria** → **verify** and **fix** by hand; on a ticket with a style leaf (one
    linking a Figma node), verify against the linked node at every breakpoint. Then confirm the criteria
    and ask the session to commit (Step 6).
  - **With a spec deviation**, at any of the stops above or as the only touchpoint → **rule** on the
    proposed amendment. For each deviation the hand-off quotes the `spec.md` line as it stands and as you
    would write it, or the new line and where it goes.
    - **Confirmed** → edit `spec.md` with the confirmed wording. The edit lands in the ticket's commit.
    - **Rejected** → the spec stands. Rework the code to it the way a reported bug is fixed (above),
      keeping the developer's edits. When Step 4 has already run, run it again.

    A ruling closes its deviation, not the ticket. After the last ruling, key the close again from the
    top of this step:

    - An unchecked leaf remains → resume Step 3.
    - Every leaf is checked and another touchpoint is still open → hand off again.
    - No touchpoint is open → commit (Step 6).

  When Step 4 stopped the dev server, say so and give the developer the command and the route to open:
  `pnpm dev:preset <alias>` and the route from the ticket's **How to verify** line.

  The stopping turn ends at its bullet.

## Step 6 — Commit

Tick the box of each `(human)` criterion the developer confirmed. Check the ticket's box in `progress.md`, then **commit** the entire body of work — the box tick folded
into the commit so the worktree is clean after, except an `inbox.md` written mid-run, which stays
uncommitted for `process-task-inbox`. A plain descriptive subject, the repo's `Co-Authored-By`
trailer, and **no** `#issue` reference (the PR's `Resolves #N` already links it; a commit that names the
issue spams its timeline).
