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

| Secret | What to put in it |
|---|---|
| `GODADDY_FTP_HOST` | Your FTP server. In cPanel → **FTP Accounts** → *Configure FTP Client*, use "FTP Server" (e.g. `ftp.jerm747.com` or the server's hostname). |
| `GODADDY_FTP_USER` | The FTP username (the cPanel login, or an FTP account you create for this). |
| `GODADDY_FTP_PASSWORD` | That account's password. |
| `GODADDY_GAMES_DIR` | Folder jerm747.games points to, **as seen from that FTP login**, e.g. `public_html/jerm747.games/` |
| `GODADDY_DEV_DIR` | Folder jerm747.dev points to, e.g. `public_html/jerm747.dev/` |

Finding the folders: cPanel → **Domains** shows each domain's "Document Root". If you use the main
cPanel FTP login, the path starts from your home folder, so `/home/<user>/public_html/jerm747.dev`
becomes `public_html/jerm747.dev/`. If you made a separate FTP account whose home is `public_html`,
drop that part: `jerm747.dev/`.

**Check the folder before the first real run.** A wrong folder means files land in the wrong place
(nothing is deleted, but it makes a mess). Do a **Dry run** first, then a real run, and look in File
Manager that `index.html` and `assets/` were updated in the right folder.

### Optional

- Connections use FTPS (encrypted). GoDaddy's certificate often doesn't match `ftp.yourdomain`, so the
  certificate check is off by default. If your host name matches the certificate, add a repository
  **variable** (not secret) `GODADDY_FTP_VERIFY_CERT` = `yes`.
- Create a dedicated cPanel FTP account limited to `public_html` so the GitHub secret can't reach
  the rest of your hosting.

## After the first deploy

Same as before: on a brand-new server folder, open `/#/admin` right away to set the admin password.
