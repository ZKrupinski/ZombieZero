#!/usr/bin/env bash
# Dedicated test-app signer, not a Play Store signing key.
set -euo pipefail
: "${ZZ_STABLE_SIGNING_PASSWORD:?Signing password must be provided privately}"

fingerprint() {
  local key="$1" digest
  [[ -s "$key" ]] || { echo "Stable test keystore missing" >&2; return 1; }
  digest="$(keytool -exportcert -keystore "$key" -storetype PKCS12 -storepass:env ZZ_STABLE_SIGNING_PASSWORD -alias zombie-zero-test | sha256sum | awk '{print $1}')"
  [[ "$digest" =~ ^[0-9a-f]{64}$ ]] || return 1
  printf '%s\n' "$digest"
}
if [[ "${1:-}" == fingerprint && "$#" == 2 ]]; then
  fingerprint "$2"
  exit
fi

[[ "${1:-}" == sign && "$#" == 5 ]] || { echo "Use: $0 fingerprint KEY | sign KEY CERT INPUT OUTPUT" >&2; exit 2; }
key="$2"; expected="$3"; input="$4"; output="$5"
[[ "$expected" =~ ^[0-9a-f]{64}$ && -s "$input" && "$input" != "$output" ]] || exit 2
[[ "$(fingerprint "$key")" == "$expected" ]] || { echo "Signing identity mismatch" >&2; exit 1; }
sdk="${ZZ_APKSIGNER:-${ANDROID_HOME:?}/build-tools/35.0.0/apksigner}"
[[ -x "$sdk" ]] || exit 1

apk_cert() {
  "$sdk" verify --print-certs "$1" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p'
}
tmp="$(mktemp "${output}.XXXXXX")"
trap 'rm -f "$tmp" "$tmp.idsig"' EXIT
if [[ "$(apk_cert "$input")" == "$expected" ]]; then
  cp "$input" "$tmp"
else
  "$sdk" sign --ks "$key" --ks-type PKCS12 --ks-key-alias zombie-zero-test \
      --ks-pass env:ZZ_STABLE_SIGNING_PASSWORD --key-pass env:ZZ_STABLE_SIGNING_PASSWORD \
      --v4-signing-enabled false --out "$tmp" "$input"
fi
[[ "$(apk_cert "$tmp")" == "$expected" ]] || { echo "Signed APK certificate mismatch" >&2; exit 1; }
"$sdk" verify --print-certs "$tmp"
mv -f "$tmp" "$output"
