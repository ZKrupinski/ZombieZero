#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
key="$temp/fixture-only.p12"
# This subprocess never changes the parent stable signing password.
export ZZ_STABLE_SIGNING_PASSWORD="$(openssl rand -hex 24)"
keytool -genkeypair -storetype PKCS12 -keystore "$key" -storepass:env ZZ_STABLE_SIGNING_PASSWORD -keypass:env ZZ_STABLE_SIGNING_PASSWORD -alias zombie-zero-test -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Ephemeral Test' >/dev/null 2>&1
cert="$(bash "$here/sign-test-apk.sh" fingerprint "$key")"
other="$(printf '%064d' 0)"
[[ "$cert" =~ ^[0-9a-f]{64}$ && "$cert" != "$other" ]]
if bash "$here/sign-test-apk.sh" fingerprint "$temp/missing" >/dev/null 2>&1; then exit 1; fi
cat > "$temp/apksigner" <<'STUB'
#!/bin/bash
set -euo pipefail
case "$1" in
  verify) printf 'Signer #1 certificate SHA-256 digest: %s\n' "$(cat "$3")";;
  sign)
    while [[ "$1" != --out ]]; do shift; done
    printf '%s' "$STUB_CERT" > "$2"
    ;;
  *) exit 9;;
esac
STUB
chmod +x "$temp/apksigner"
export ZZ_APKSIGNER="$temp/apksigner" STUB_CERT="$cert"
printf '%s' "$cert" > "$temp/matching.apk"
bash "$here/sign-test-apk.sh" sign "$key" "$cert" "$temp/matching.apk" "$temp/copy.apk"
cmp "$temp/matching.apk" "$temp/copy.apk"
printf '%s' "$other" > "$temp/incorrect.apk"
bash "$here/sign-test-apk.sh" sign "$key" "$cert" "$temp/incorrect.apk" "$temp/fixed.apk"
[[ "$(cat "$temp/fixed.apk")" == "$cert" ]]
if bash "$here/sign-test-apk.sh" sign "$key" "$other" "$temp/incorrect.apk" "$temp/unsafe.apk" >/dev/null 2>&1; then exit 1; fi
[[ ! -e "$temp/unsafe.apk" ]]
export STUB_CERT="$other"
if bash "$here/sign-test-apk.sh" sign "$key" "$cert" "$temp/incorrect.apk" "$temp/bad.apk" >/dev/null 2>&1; then exit 1; fi
[[ ! -e "$temp/bad.apk" ]]
echo "Signing helper: 5 cases passed"
