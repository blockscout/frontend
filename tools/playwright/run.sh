#!/bin/bash

# Usage: tools/playwright/run.sh [--changed[=<ref>]] [--base <ref>] [--docker] [--docker-deps] [<playwright args>...]

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"

# The tsconfig's rootDir spans the tools folder, as the sibling tools' does, so the entry point lands
# one level deeper than the outDir.
"$ROOT/node_modules/.bin/tsc" -p "$DIR/tsconfig.json"
node "$DIR/dist/playwright/index.js" "$@"
