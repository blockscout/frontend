# Delegation boundary — what this repo adds

The local part of home's `delegation.md`. Home's file says who gets a leaf that neither list names. Loosen or
tighten the boundary here with a normal PR, never per task.

## Agents, within bounds

- **Demo deploys**, with the `deploy-demo` skill.
- **Fixing a red CI run** includes updating a Playwright baseline when a spec requirement the commit cites
  explains the diff. Any other visual diff stops for a human.

## Humans only

- **Generating and eyeballing Playwright screenshot baselines**, beyond the case above. It waits until the
  component matches the mockup: a baseline of placeholder presentation is worse than no baseline. The test
  scaffolds (`*.pw.tsx` files, fixtures, mock data) are the agent's.
