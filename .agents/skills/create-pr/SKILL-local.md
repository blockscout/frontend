# Create PR — what this repo adds

The local part of home's `create-pr` skill.

## Labels

Before applying a label, read `./docs/ISSUE_LABELS.md`. Apply with `gh pr edit <N> --add-label <label>`.

1. **Category — exactly one, in every mode.** Take it from the labels of the issue the branch names
   (`gh issue view <ISSUE_NUMBER> --json labels`) when that issue carries one category. When the branch
   names no issue, or the issue carries none or more than one, pick the one that fits the work and say
   which in the output. Several labels of the same category are fine. Do not copy the issue's other labels.
2. **Scope — Modes B and C**, from the real diff: `ENVs` if `./docs/ENVS.md` changed; `breaking changes`
   if the description says something is not backwards compatible. A Mode A draft gets the category only:
   its scope labels wait for Mode B.

## Check

```bash
pnpm release check-pr <N>
```

It names what is wrong with the body headings, the placeholders and the labels. The PR check
(`.github/workflows/pull-request-check.yml`) runs the same command, and fails a non-draft PR whose labels
break the category rule.

## Description template

Use the template from `./docs/PULL_REQUEST_TEMPLATE.md` as the base. Read it and fill in each section.

- **Description:** the items the home skill gives for the description, in its order.
- **Environment variables:** if any env vars were added, changed, or removed, compare or read
  `./docs/ENVS.md` and fill the **Environment variables** section with each variable change and its
  **purpose** (write "None" if there are none):
  - **Bad:** "Added `NEXT_PUBLIC_VIEWS_TX_GROUPED_FEES` environment variable to the documentation."
  - **Good:** "Added `NEXT_PUBLIC_VIEWS_TX_GROUPED_FEES` to group transaction fees into one section on the transaction page."
  - **Good:** "Extended possible values for `NEXT_PUBLIC_VIEWS_TX_ADDITIONAL_FIELDS` with set_max_gas_limit to display the maximum gas price set by the transaction sender."
  - **Good:** "Introduced a new option, `"fee reception"`, for the `NEXT_PUBLIC_NETWORK_VERIFICATION_TYPE` variable."
- **Minimum API version:** fill the **Minimum API version** section from the spec header's **Minimum API
  version** row, with every service the row lists. Mode C, or a spec header without that row → infer from
  the diff or write "None".

## After the PR is created

**Offer the demo — Mode C only**, when grilling in this session settled
[the demo question](../../reference/tasks/project-local.md#demo). Offer
[the runs](../deploy-demo/demo-entries.md#the-runs) for that answer. An answer of `none`, or a session that
never grilled, gets no offer.
