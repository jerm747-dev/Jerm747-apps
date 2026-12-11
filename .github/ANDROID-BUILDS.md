# Building the Android apps on GitHub

Three manual workflows build APKs in the cloud. Start one from the GitHub phone app or
github.com: **Actions** tab > pick the workflow > **Run workflow** > choose the options.
When the run finishes, the APK is under **Artifacts** on the run page (downloaded as a zip,
kept for 14 days). The repository is public, so any signed-in GitHub user can download
these artifacts.

| Workflow | Options | Output |
| --- | --- | --- |
| Build Jerm747 Arcade APK | `debug` (no secrets), `deviceTest`, `release` | `Jerm747-Arcade-<version>-<variant>.apk` |
| Build Beat Room APK | `debug`, `release` | `Jerm747-Beat-Room-<version>-<variant>.apk` |
| Build Patch Bay APK | Signed on/off | `PatchBay-<version>.apk` |

## Signing secrets

Keys never go in the repository. Add them under **Settings > Secrets and variables >
Actions > New repository secret**. Use the same keystore you sign with today, or the new
APK will not install over the existing app.

Turn a keystore file into the text for a `*_KEYSTORE_BASE64` secret:

- macOS: `base64 -i my-key.jks | pbcopy`
- Linux: `base64 -w0 my-key.jks`
- Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("my-key.jks")) | Set-Clipboard`

| Build | Secrets |
| --- | --- |
| Arcade `release` | `ARCADE_RELEASE_KEYSTORE_BASE64`, `ARCADE_RELEASE_KEYSTORE_PASSWORD`, `ARCADE_RELEASE_KEY_ALIAS`, `ARCADE_RELEASE_KEY_PASSWORD` (from `keystore.properties`) |
| Arcade `deviceTest` | `ARCADE_TEST_KEYSTORE_BASE64`, `ARCADE_TEST_KEYSTORE_PASSWORD`, `ARCADE_TEST_KEY_ALIAS`, `ARCADE_TEST_KEY_PASSWORD` (from `device-test-keystore.properties`) |
| Beat Room `debug` | `BEATROOM_TEST_KEYSTORE_BASE64` (your `test-signing/beatroom-test.jks`) |
| Beat Room `release` | `BEATROOM_RELEASE_KEYSTORE_BASE64`, `BEATROOM_RELEASE_KEYSTORE_PASSWORD`, `BEATROOM_RELEASE_KEY_ALIAS`, `BEATROOM_RELEASE_KEY_PASSWORD` |
| Patch Bay signed | `PATCHBAY_KEYSTORE_BASE64`, `PATCHBAY_KEYSTORE_PASSWORD`, `PATCHBAY_KEY_ALIAS` |

A `*_KEY_PASSWORD` secret can be left out when it matches the keystore password. If a
needed secret is missing, the run stops early and names it.
