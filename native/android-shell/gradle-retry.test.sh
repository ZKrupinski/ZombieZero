#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export STATE="$tmp/count" DELAYS="$tmp/delays"
export PATH="$tmp:$PATH"

cat > "$tmp/sleep" <<'FAKE'
#!/usr/bin/env bash
echo "$1" >> "$DELAYS"
FAKE
chmod +x "$tmp/sleep"

cat > "$tmp/fake-build" <<'FAKE'
#!/usr/bin/env bash
n=$(cat "$STATE")
n=$((n+1))
echo "$n" > "$STATE"
case "$1" in
  clean) exit 0 ;;
  rate-limit|persistent)
    if [[ "$1" == rate-limit && "$n" == 2 ]]; then exit 0; fi
    echo "> Could not GET 'https://repo.maven.apache.org/maven2/example.pom'. Received status code 429 from server: Too Many Requests"
    ;;
  wrapper)
    if (( n == 2 )); then exit 0; fi
    echo 'Downloading https://services.gradle.org/distributions/gradle.zip'
    echo 'java.net.SocketTimeoutException: Read timed out'
    ;;
  missing)
    echo "> Could not GET 'https://repo.maven.apache.org/maven2/missing.pom'. Received status code 404 from server: Not Found"
    ;;
  compile)
    echo 'MainActivity.java:10: error: cannot find symbol'
    ;;
  unrelated)
    echo 'Compilation failed: invalid constant HTTP status code 429'
    ;;
esac
exit 13
FAKE

check() {
  local expected_status="$2" expected_calls="$3" expected_delays="$4" rc=0
  echo 0 > "$STATE"
  : > "$DELAYS"
  bash "$root/gradle-retry.sh" bash "$tmp/fake-build" "$1" > "$tmp/output" || rc=$?
  [[ "$rc" == "$expected_status" && "$(cat "$STATE")" == "$expected_calls" && "$(paste -sd , "$DELAYS")" == "$expected_delays" ]] || {
    echo "Failed case $1: status $rc, calls $(cat "$STATE"), delays $(paste -sd , "$DELAYS")" >&2
    cat "$tmp/output" >&2
    exit 1
  }
}
check clean 0 1 ''
check rate-limit 0 2 15
check wrapper 0 2 15
check persistent 13 3 15,30
check missing 13 1 ''
check compile 13 1 ''
check unrelated 13 1 ''
echo 'Gradle retry checks passed (7 cases).'
