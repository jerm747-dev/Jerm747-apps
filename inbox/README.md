# Zip inbox

Put a `.zip` in one of these folders on `main` and the **Zip to PR** action unpacks it over that
site's folder on a new `zip/...` branch and opens a pull request. Merge it, then deploy.

| Folder | Unpacked into | Deploy with |
|---|---|---|
| `inbox/games/` | `jerm747-games/` | Deploy websites → jerm747.games |
| `inbox/dev/` | `jerm747-dev/` | Deploy websites → jerm747.dev |
| `inbox/flowtainment/` | `jerm747-dev/public/sites/flowtainment/` | Deploy a jerm747.dev site → flowtainment |
| `inbox/747heavy/` | `jerm747-dev/public/sites/747-heavy/` | Deploy a jerm747.dev site → 747-heavy |
| `inbox/waverun-heavy/` | `jerm747-dev/public/sites/747-heavy/games/wave-run-747/` | Deploy a jerm747.dev site → 747-heavy |
| `inbox/747gp-heavy/` | `jerm747-dev/public/sites/747-heavy/games/747gp/` | Deploy a jerm747.dev site → 747-heavy |
| `inbox/747gp-games/` | `jerm747-games/public/projects/747GP/` | Deploy websites → jerm747.games |
| `inbox/waverun-games/` | `jerm747-games/public/projects/wave-run-747/` | Deploy websites → jerm747.games |
| `inbox/747gp/` | `747GP/` | (not deployed by a workflow yet) |

- Easiest from the phone: the **747 Hover Deck** app (`admin-app/`). Or the GitHub app / github.com:
  open the folder, **Add file → Upload files**, commit to `main`.
- If everything in the zip sits inside one folder (`flowtainment-v3/index.html`), that wrapper folder is
  dropped. It's kept when the site already has a folder with that name (a zip of `src/` lands in `src/`).
- Files are added or replaced. **Nothing is deleted**, so to remove a file, delete it in a normal commit.
- `__MACOSX/`, `.DS_Store`, `.git/` and `node_modules/` inside the zip are ignored. Paths that try to
  leave the folder (`../`) make the run fail without changing anything.
- Merging the PR also removes the zip from the inbox. A failed run is shown in Actions with the reason.
- GitHub's website upload stops at 25 MB per file; the admin app allows up to 75 MB.
