#!/usr/bin/env bash
set -euo pipefail

slug="$1"
log="$2"
if [[ ! "$slug" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]; then
  echo "Invalid styleguide preview alias slug" >&2
  exit 1
fi

expected="Version Preview Alias URL: https://${slug}-zudo-sg.takazudo.workers.dev"
if grep -Fxq -e "$expected" -e "│  $expected" "$log"; then
  printf '%s\n' "$expected" | cut -d ' ' -f 5
else
  echo "Cloudflare CLI did not report the expected styleguide preview alias" >&2
  exit 1
fi
