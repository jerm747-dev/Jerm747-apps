#!/usr/bin/env bash
# Upload a built site to GoDaddy over FTPS, sending only files that changed since the last
# successful deploy. It NEVER deletes anything on the server, and it never touches api/data/.
#
# Usage: ftp-upload.sh <dist-dir> <old-manifest-or-empty> <new-manifest-out> <dry-run:true|false>
# Env:   FTP_HOST FTP_USER FTP_PASSWORD FTP_DIR  (from repository secrets)
set -euo pipefail

DIST="$1"; OLD="$2"; NEW="$3"; DRY="$4"
STAGE="$(mktemp -d)"

# 1. Hash every file in the build except the server's data folder.
( cd "$DIST" && find . -type f ! -path './api/data/*' -print0 | LC_ALL=C sort -z | xargs -0 sha256sum ) > "$NEW"

# 2. Keep only lines that are new or changed compared with the last deploy.
if [[ -n "$OLD" && -s "$OLD" ]]; then
  LC_ALL=C comm -13 <(LC_ALL=C sort "$OLD") <(LC_ALL=C sort "$NEW") > changed.txt
  echo "Compared with the last deploy."
else
  cp "$NEW" changed.txt
  echo "No record of a previous deploy, so every file will be uploaded."
fi
cut -c67- changed.txt > changed-paths.txt
COUNT=$(wc -l < changed-paths.txt)
TOTAL=$(wc -l < "$NEW")
echo "$COUNT of $TOTAL files to upload."
{
  echo "### $COUNT of $TOTAL files to upload"
  echo '```'; head -n 200 changed-paths.txt; [[ $COUNT -gt 200 ]] && echo "... and $((COUNT-200)) more"; echo '```'
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"

# 2b. Record the file list on the run as a notice, so the 747 Hover Deck Deploys tab can show it
#     (GitHub keeps annotations with the run; first line is machine-readable).
{
  printf 'files %s of %s%s\n' "$COUNT" "$TOTAL" "$([[ "$DRY" == "true" ]] && echo ' (dry run, nothing uploaded)')"
  head -n 400 changed-paths.txt | sed 's#^\./##'
  if [[ $COUNT -gt 400 ]]; then echo "... and $((COUNT-400)) more"; fi
} > deploy-notice.txt
msg="$(sed -e 's/%/%25/g' -e 's/\r/%0D/g' deploy-notice.txt | awk 'BEGIN{ORS="%0A"} {print}')"
echo "::notice title=Deploy files::${msg%\%0A}"
rm -f deploy-notice.txt

if [[ "$DRY" == "true" ]]; then echo "Dry run: nothing uploaded."; exit 0; fi
if [[ $COUNT -eq 0 ]]; then echo "Nothing changed."; exit 0; fi

# 3. Copy only the changed files into a staging folder, then mirror it up (no --delete).
LIST="$PWD/changed-paths.txt"
( cd "$DIST" && tr '\n' '\0' < "$LIST" | xargs -0 cp --parents -t "$STAGE" )

: "${FTP_HOST:?Missing secret GODADDY_FTP_HOST}" "${FTP_USER:?Missing the FTP user secret for this site}"
: "${FTP_PASSWORD:?Missing the FTP password secret for this site}" "${FTP_DIR:?Missing the folder secret for this site (use / if the FTP account opens straight into the site folder)}"

LFTP_PASSWORD="$FTP_PASSWORD" lftp --env-password -u "$FTP_USER" "$FTP_HOST" <<LFTP
set cmd:fail-exit yes
set net:max-retries 3
set net:timeout 30
set ftp:ssl-force true
set ftp:ssl-protect-data true
set ssl:verify-certificate ${FTP_VERIFY_CERT:-no}
mirror --reverse --overwrite --no-perms --parallel=4 --verbose "$STAGE/" "$FTP_DIR"
bye
LFTP
echo "Uploaded $COUNT files."
