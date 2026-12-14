# Deploy jerm747.games and jerm747.dev from your phone

The **Deploy websites** workflow builds each site (`npm run build`) and uploads its `dist/` folder to
GoDaddy over FTPS. It replaces the manual cPanel File Manager upload.

## Run it

1. Open the repo in the GitHub app or github.com → **Actions** → **Deploy websites** → **Run workflow**.
2. Pick the site (`both`, `jerm747.games` or `jerm747.dev`) and tap **Run workflow**.
3. Optional: tick **Dry run** first. It builds and lists the files that would be uploaded, and uploads nothing.
   The list is on the run's summary page.

The workflow runs from the branch you pick in the Run workflow menu (normally `main`).

## What it will never do

- **It never deletes anything on the server.** Files are only added or overwritten. Game folders
  you put in `projects/`, client builds in `sites/`, `jeremy.jpg` and anything else you uploaded by
  hand stay where they are. (So a file you remove from the repo also stays on the server until you
  delete it in File Manager.)
- **It never uploads into `api/data/`**, so your projects, messages, stats and admin password are untouched.

## Only changed files are uploaded

After each successful deploy the workflow keeps a list of file fingerprints (in the Actions cache).
The next run uploads only files that are new or changed. The very first run, or a run after the cache
expires (7 days without a deploy), uploads everything: jerm747.games is about 2.3 GB, so allow
20–60 minutes for that one. Tick **Upload every file** to force a full upload.

## One-time setup: add these secrets

GitHub → repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.

Each site uploads with its own FTP account (cPanel → **FTP Accounts**).

| Secret | What to put in it |
|---|---|
| `GODADDY_FTP_HOST` | Your FTP server, shared by all accounts. In cPanel → **FTP Accounts** → *Configure FTP Client*, use "FTP Server". |
| `GODADDY_GAMES_FTP_USER` | The jerm747.games FTP username, in full (e.g. `games@jerm747.games`). |
| `GODADDY_GAMES_FTP_PASSWORD` | That account's password. |
| `GODADDY_GAMES_DIR` | The jerm747.games folder **as seen from that FTP account**. See below. |
| `GODADDY_DEV_FTP_USER` | The jerm747.dev FTP username, in full. |
| `GODADDY_DEV_FTP_PASSWORD` | That account's password. |
| `GODADDY_DEV_DIR` | The jerm747.dev folder as seen from that FTP account. |

Optional fallbacks: `GODADDY_FTP_USER` and `GODADDY_FTP_PASSWORD`. A site uses these only when its own
user or password secret is missing. The run log says which one each site used. You can't read a
secret back in GitHub, so if your accounts share a password today it's simplest to still add each
site's own password secret: when one changes, you update just that secret.

Finding the folders: in cPanel → **FTP Accounts**, each account shows its directory. If an account
opens straight into the site's own folder (its directory is the site's Document Root from cPanel →
**Domains**), set that site's folder secret to `/`. If it opens higher up, give the path from there,
e.g. `public_html/jerm747.dev/` for the main cPanel login.

**Check the folder before the first real run.** A wrong folder means files land in the wrong place
(nothing is deleted, but it makes a mess). Do a **Dry run** first, then a real run, and look in File
Manager that `index.html` and `assets/` were updated in the right folder.

### Optional

- Connections use FTPS (encrypted). GoDaddy's certificate often doesn't match `ftp.yourdomain`, so the
  certificate check is off by default. If your host name matches the certificate, add a repository
  **variable** (not secret) `GODADDY_FTP_VERIFY_CERT` = `yes`.
- Per-site FTP accounts limited to each site's folder are safest: a leaked secret can only reach that one site.

## After the first deploy

Same as before: on a brand-new server folder, open `/#/admin` right away to set the admin password.

## One site inside jerm747.dev (Flowtainment, 747 Heavy)

**Deploy a jerm747.dev site** uploads just `jerm747-dev/public/sites/<site>/` to
`<GODADDY_DEV_DIR>/sites/<site>/`, with no build, so an update goes live in a minute or two instead
of rebuilding all of jerm747.dev. Pick `flowtainment` or `747-heavy`. It uses the same jerm747.dev
secrets and the same rules (never deletes, only changed files). The full **Deploy websites →
jerm747.dev** run still includes these folders too.

To update from the phone: upload a zip in the admin app (Flowtainment or 747 Heavy page, see
`inbox/README.md`), merge the PR that appears, then deploy (dry run first the very first time).
