# Agent configuration

The shared instruction set for the coding agents used in this repo. Every document has one source of truth
here; each tool reads it through its own directory via symlinks.

| Path | What it is | Reached by |
|---|---|---|
| `AGENTS.md` | Always-loaded project context | `.claude/CLAUDE.md` → here, and a root `AGENTS.md` link |
| `rules/*.md` | Coding rules, scoped to file patterns | `.claude/rules/` and `.cursor/rules/` |
| `rules/*-local.md` | Local rules | The same as the other rules |
| `skills/*/SKILL.md` | Workflows loaded on invocation | `.claude/skills/` → here |
| `skills/<name>/<file>-local.md` | Local parts of home's skills | The home skill file that names it |
| `reference/**/<file>-local.md` | Local parts of home's reference documents | The home skill or document that names it |
| `GLOSSARY.md` | The codenames of products and features | A pointer from `AGENTS.md` or a skill |
| `tasks/` | Task folders | Home's task skills |

Cross-references between all of these are machine-checked: `pnpm lint:doc-links`.

The home rules and skills are in the home repo, `blockscout/frontend-home`. Its
[`.agents/README.md`](https://github.com/blockscout/frontend-home/blob/main/.agents/README.md) owns the
contract for every file here. Read in it:

- "The rules contract", before adding a rule or changing the frontmatter of one.
- "Local rules in a child", before adding or changing a local rule.
- "Local parts of a skill in a child", before adding or changing a local part.

To check what actually loaded in a session, run `/context` in Claude Code and look under **Memory files**.
