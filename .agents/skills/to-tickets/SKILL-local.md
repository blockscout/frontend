# To tickets — what this repo adds

The local part of home's `to-tickets` skill.

## Leaf skills

The project skills a leaf can run. Each has a user-facing interview whose answers go in the ticket's **Skill
inputs**.

| Skill | The leaf |
| --- | --- |
| `add-api-resource` | declare an API resource and its response type |
| `publish-beta-types` | publish and pin the types of an API version that is not released yet. It comes before the leaf that declares the resource |
| `add-env-var`, `deprecate-env-var` | add or retire a `NEXT_PUBLIC_*` variable |
| `add-new-page` | scaffold a page and its route plumbing. This is the scaffold leaf that comes before the style leaves. Its interview is Step 0 |

## Visual tests

A visual test (`*.pw.tsx`) is not a required layer of a slice, and not a leaf by default. Read the Purpose section
of `.agents/rules/tests-visual.md` before adding a suite: extend or pack an existing one first.
