# Zombie ZERO stable Android test APK

User approved a new fixed-signature test app when the older test identities
could not be recovered. Launcher label: **Zombie ZERO**. New application ID:
`com.rebeltree.zombiezero.test`. Java namespace remains unchanged. This is a
separate app sandbox; saved data in `com.rebeltree.zombieballs` and
`com.rebeltree.zombieballs.qa` is not automatically transferred. Do not uninstall
or overwrite those legacy apps.

Stable link after deployment:
https://github.com/ZKrupinski/ZombieZero/releases/download/android-stable-latest/Zombie-ZERO.apk

The CI build uses the dedicated private PKCS12 test signing key from repository
Actions secrets `ZZ_ANDROID_STABLE_KEYSTORE_B64` and
`ZZ_ANDROID_STABLE_KEYSTORE_PASSWORD`. The public certificate SHA-256 is pinned
in `native/android-shell/stable-test.cert.sha256`. No signing key is generated on
a cache miss. PR checks use only an ephemeral fixture signer, and never upload a
public APK. Main fails closed unless the restored private key matches the pinned
public certificate. Explicit APK re-signing avoids Gradle's temporary debug key.
Publisher checks APK hash, pinned public signer, label, package ID, source commit
and monotonic version against the preceding stable release before replacing it.
Legacy rolling and QA tags are untouched. This is not a Play Store signing key.

Keep the encrypted PKCS12 and password separately backed up through trusted
private storage; never put the key/password in Git, logs, artifacts, or chat.
