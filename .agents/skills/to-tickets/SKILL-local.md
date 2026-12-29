# To tickets — what this repo adds

The local part of home's `to-tickets` skill.

## Leaf skills

| Skill | The leaf |
| --- | --- |
| `add-api-resource` | declare an API resource and its response type |
| `publish-beta-types` | publish and pin the types of an API version that is not released yet. It comes before the leaf that declares the resource |
| `add-env-var`, `deprecate-env-var` | add or retire a `NEXT_PUBLIC_*` variable |
| `add-new-page` | scaffold a page and its route plumbing. It is the project skill that scaffolds. Its interview is Step 0 |

## Visual tests

A visual test (`*.pw.tsx`) is not a required layer of a vertical slice, and not a leaf by default. Before
adding a suite, read [Purpose](../../rules/tests-visual.md#purpose).
