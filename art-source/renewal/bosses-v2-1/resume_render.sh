#!/bin/sh
# Invoke only if corresponding render lane has actually stopped; never double-render a running lane.
set -eu
cd "$(dirname "$0")"
ids="${1:?comma-separated missing boss IDs}"
blender -b --factory-startup -t 2 --python render_bosses.py -- \
 --out finalframes --ids "$ids" --samples 32 --threads 2 --render-percent 125 --save-models
