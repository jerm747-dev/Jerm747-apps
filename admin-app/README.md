# 747 Hover Deck

One phone app for pushing the buttons: upload a zip, merge what it produced, deploy, and watch the
runs. Organised by site: **Games**, **Music**, **Dev**, **Flowtainment**, **747 Heavy** and **Meshy Studio**.

Tabs: **Console** (one page per site), **Websites** (the live sites inside the app, with Reload),
**Deploys** (last deploy per site with time and file count, tap through to the exact files a deploy
sent; the versions in the repo for each site and game; this app's version and whether a newer build
is out), **Admin** (each site's admin pages, opened in your browser so saved sign-ins work) and **Settings**. While a deploy is running, a progress bar with the current step stays at the top of every
tab; when it finishes it says so and offers **Reload site**. (GitHub reports progress per step, so the
bar moves step by step; the upload step is the long one.)

The UI is plain HTML/JS in `web/`. The same files run three ways:

- **Android APK**: `android/` is a small WebView shell that bundles `web/` at build time.
- **Any browser**: `npm run serve` (or any static host) and open the page; handy for testing on a PC.
- **Tests**: `npm test` (unit tests, no install needed) and `npm run test:e2e` (Chromium, GitHub mocked).

It talks straight to the GitHub API with your own token. There are no secrets in this repo, and
nothing goes through any other server.

## Get the APK

**On the phone:** open <https://github.com/jerm747-dev/Jerm747-apps/releases/download/hover-deck-latest/747-Hover-Deck.apk>
(always the newest build from `main`), tap the download, and allow your browser to install apps when
Android asks. No GitHub sign-in or unzipping needed.

The **Build 747 Hover Deck APK** workflow builds it automatically whenever `admin-app/` changes on `main` (and
for every pull request that touches it). Open the run in Actions and download the artifact, or
start it yourself from the Dev site page in the app ("Build this admin app").

Set these optional secrets once so each new build installs over the old one and keeps your token:
`ADMIN_KEYSTORE_BASE64`, `ADMIN_KEYSTORE_PASSWORD`, `ADMIN_KEY_ALIAS`, `ADMIN_KEY_PASSWORD`.
Make a key on your PC with
`keytool -genkeypair -v -keystore admin.jks -alias admin -keyalg RSA -keysize 2048 -validity 10000`,
then `base64 -w0 admin.jks` (or `certutil -encode` on Windows) for the first secret. Without them the
build uses a throwaway key and you have to uninstall before installing a newer one.

## Version number

`admin-app/VERSION` holds the major.minor (`0.3`). Every cloud build adds its build number, so APKs
are `0.3.<build>` and always count up. The header shows the installed version, the Deploys tab shows
it next to the newest build, and the download page names the version too.

## First run: the token

Make a **fine-grained personal access token** (github.com → Settings → Developer settings →
Fine-grained tokens):

- Repository access: `Jerm747-apps`, `jerm747-player`, `meshy-studio`.
- Permissions: **Actions** read and write, **Contents** read and write, **Pull requests** read and write
  and **Checks** read, which the Deploys tab uses for file lists on the private music repo (Metadata read is added automatically).

Paste it in Settings. It is stored only on the phone (app storage), and **Save and check** confirms it works.

## What each site page does

| Site | Upload | Buttons | Repo |
|---|---|---|---|
| Games | zip → `inbox/games/`, 747 GP → `inbox/747gp-games/`, Wave Run → `inbox/waverun-games/`, patch → `patches/` | Deploy jerm747.games, Build Arcade APK | Jerm747-apps |
| Music | zip → `inbox/site/`, **Add a song** (audio + details) | Deploy jerm747.com, Build Beat Room APK | jerm747-player (+ Jerm747-apps for the APK) |
| Dev | zip → `inbox/dev/`, patch → `patches/` | Deploy jerm747.dev, Build Patch Bay APK, Build this admin app | Jerm747-apps |
| Flowtainment | zip → `inbox/flowtainment/` | Deploy Flowtainment | Jerm747-apps |
| 747 Heavy | Wave Run zip → `inbox/waverun-heavy/`, 747 GP zip → `inbox/747gp-heavy/`, whole-site zip → `inbox/747heavy/` | Deploy 747 Heavy | Jerm747-apps |
| Meshy Studio | pack zip → `inbox/` | Run Meshy queue (dry run, jobs, pack, zip link), shows `STATUS.md` | meshy-studio |

The usual loop: **upload zip → "Waiting to merge" shows the PR → Merge → Deploy (dry run first if
unsure) → watch Recent runs** (refreshes on its own while something is running). Deploys and the
Meshy queue default to a dry run; a real run asks you to confirm.

**Add a song** (Music page, `web/js/songs.js`): pick an audio file, type the title, artists, BPM,
date and types, tap Add a song. The app pushes a throwaway branch `song-upload/<song>-<time>` to
jerm747-player; its **Add a song** workflow adds the song to the catalog, uploads just that audio file
to the server's `audio/` folder, deploys the site and deletes the branch. Details and setup:
`.github/ADD-SONG.md` in jerm747-player.

To add a site or a button, edit `web/js/sites.js`. `npm test` checks that every workflow and input
it names exists in `.github/workflows/`.

## Upload wizard

Console → **Upload wizard** (`web/js/zipread.js`, `web/js/wizard-match.js`). Pick one or more zips;
a zip that holds only other zips (plus an optional README) is opened as a bundle and each inner zip
is placed on its own. For each zip the wizard reads the file list and any README, then scores every
upload target in `sites.js` (the ones with `dest`, `hints` or `signature`):

- exact path overlap with that folder on `main` (the folder tree is read once per session),
  after dropping a single wrapper folder the same way `unzip-safe.py` does;
- names in the zip file name or README (`hints`), and a required file (`signature`, e.g.
  `Meshy_Queue.csv` for Meshy packs);
- the same file names at different depths, which it flags as "folders look shifted".

It shows a confidence badge, the reasons, and questions where it isn't sure: two close matches,
a game that has copies on two sites (pick one or **All copies**), every file being new, or nothing
matching (default **Skip**). Nothing uploads until you tap Upload and confirm. Each zip then goes to
the chosen inbox like a normal upload, and the wizard lists the next step for each one.
Zips over the app's upload limit are blocked; upload those from a computer.

## Meshy Studio on your PC (later)

The app has a slot (Settings → Meshy Studio address) for a link to the Meshy Studio UI running on
your PC. That only works once your phone can reach the PC. The simplest safe way is
[Tailscale](https://tailscale.com) on both (free, private, nothing opened to the internet): then the
address is like `http://your-pc:8080/Meshy-Studio/`. Opening the PC to the internet directly isn't
recommended, because Meshy Studio holds your API keys. The cloud queue (Run Meshy queue) works without any of this.

## Develop

```
cd admin-app
npm test                 # unit + config tests
npm install && npx playwright install chromium && npm run test:e2e
npm run serve            # http://127.0.0.1:8747/
bash test/zip-to-pr.test.sh   # from the repo root: zip inbox script
```
