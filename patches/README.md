# Patch inbox

Drop a `.patch` or `.diff` file in this folder on `main` and GitHub opens a pull request for it.

## From your phone

1. In the GitHub app or on github.com, open this `patches/` folder.
2. Tap **Add file → Upload files**, pick the patch, and choose **Commit directly to the main branch**.
3. Within a minute or two the **Patch to PR** action applies it on a new `patch/...` branch and opens a PR.
   Review and merge it when you're ready. Merging also removes the patch file from this folder.

## What it handles

- Patches made with `git format-patch` (keeps their commit message) or a plain `git diff`.
- Paths from the repo root (`747GP/race.html`) or from inside one app folder (`src/App.jsx`). The folder is found automatically.
- Several patches in one upload: each gets its own branch and PR.

## When it doesn't work

- **Patch doesn't apply:** the run fails (GitHub notifies you) and its summary shows which files clashed.
  Delete the patch from this folder and upload a refreshed one.
- **Branch pushed but no PR:** turn on *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*,
  then open the run's summary for a ready-made link, or re-run it from **Actions → Patch to PR → Run workflow**.
- Re-running is safe: patches that already have a branch are skipped.
