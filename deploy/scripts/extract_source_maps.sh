#!/bin/bash

# Moves the browser source maps of a build out of the app, so that the image ships none of them.
#
# Usage: extract_source_maps.sh <static dir of the build> <output dir>
#
# The output dir gets the chunks as they were built, each with the reference to its map, and the maps:
# the layout `rollbar-cli upload-sourcemaps` scans. It stays empty for a build made without source maps.

set -euo pipefail

static_dir=$1
output_dir=$2

mkdir -p "$output_dir"

if [ -z "$(find "$static_dir" -type f -name '*.map' -print -quit)" ]; then
  exit 0
fi

cp -R "$static_dir/." "$output_dir/"
find "$output_dir" -type f ! -name '*.js' ! -name '*.js.map' -delete
find "$output_dir" -mindepth 1 -type d -empty -delete

find "$static_dir" -type f -name '*.map' -delete

# Only the last line is a reference to the map: a chunk can also quote one inside the code it bundles.
# `-i.bak` is the one in-place form GNU, BusyBox and BSD sed all accept.
find "$static_dir" -type f -name '*.js' -exec sed -i.bak -e '${/^\/\/# sourceMappingURL=.*\.map$/d;}' {} \;
find "$static_dir" -type f -name '*.css' -exec sed -i.bak -e '$s|/\*# sourceMappingURL=[^*]*\.map\*/$||' {} \;
find "$static_dir" -type f -name '*.bak' -delete
