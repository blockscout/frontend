#!/bin/bash

# Usage: tools/playwright/run.sh [--changed[=<ref>]] [--base <ref>] [--docker] [--docker-deps] [<playwright args>...]

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"

"$ROOT/node_modules/.bin/tsc" -p "$DIR/tsconfig.json"
node "$DIR/dist/index.js" "$@"
