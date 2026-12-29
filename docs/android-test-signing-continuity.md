# Android test APK signing continuity

The Android launcher label is **Zombie ZERO**. The existing application ID
`com.rebeltree.zombieballs` must not change: Android's update path and local
game data depend on both application ID and certificate. The historical
`android-test-latest/ZOMBIE-BALLS-debug.apk` asset name is retained for old links.

Current public test identities:
- Regular v738: certificate SHA-256 `555daa38ca6f6072f5b4564ee757548d1ee9ede4a5171a4ed4a1a3aeaad11dc8`.
- Separate QA v744: certificate SHA-256 `11d683d7c4660933cf9e79f1ff9730bac7938fc4b245bdb2da9a4ad7206e422d`.

Both old and recent CI jobs reported the same debug signing cache hit, but
assembled APK certificate digests differed. The build now exports the restored
keystore's public certificate digest, explicitly signs with that key if Gradle
produced a different signer, and verifies the final APK certificate and app
label. The publisher checks package, version and signer against the previous
regular release before replacing it.

No new key is generated if the old cache is missing; a different certificate
is not an update. Cache is not durable backup. A repository maintainer can
privately restore the *existing matching Android debug keystore* through the
repository Actions secret `ZZ_ANDROID_TEST_KEYSTORE_B64` (base64 of the existing
keystore with its original standard debug password/alias). The public digest
must match one of the validated identities above. Never place a keystore or
credential in Git, artifacts, logs, or messages. Do not use these debug keys
for Play Store production signing.

If the regular signing certificate cannot be recovered, retain the previous
APK and its data. Do not ask players to delete the installed app; QA is a
separate package and does not import the regular app's saves automatically.
