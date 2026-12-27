#!/usr/bin/env bash
# Retry transient repository/wrapper downloads; fail immediately for build errors.
set -uo pipefail

if (( $# == 0 )); then
  echo 'Usage: gradle-retry.sh command [args...]' >&2
  exit 2
fi

log=$(mktemp) || exit 1
trap 'rm -f "$log"' EXIT

transient_download_failure() {
  local transfer='Could not (GET|HEAD|download)|Downloading https?://|Failed to download|Server returned HTTP response code:.*https?://'
  local temporary='(status code|response code:|server returned HTTP response code:) (408|429|500|502|503|504)([^0-9]|$)|SocketTimeoutException|ConnectException|read timed out|connect timed out|connection (reset|refused|timed out)|temporary failure in name resolution|UnknownHostException|network is unreachable|remote host terminated the handshake'
  LC_ALL=C grep -Eiq "$transfer" "$log" && LC_ALL=C grep -Eiq "$temporary" "$log"
}

for attempt in 1 2 3; do
  # Keep full Gradle output visible in the job and preserve its exit status.
  "$@" 2>&1 | tee "$log"
  status=("${PIPESTATUS[@]}")
  if (( status[1] != 0 )); then exit "${status[1]}"; fi
  result=${status[0]}
  if (( result == 0 )); then exit 0; fi
  if (( attempt == 3 || result >= 126 )) || ! transient_download_failure; then
    exit "$result"
  fi
  delay=$((attempt * 15))
  echo "::warning::Transient Gradle download failure (attempt $attempt/3). Retrying in ${delay}s."
  sleep "$delay" || exit "$result"
done
