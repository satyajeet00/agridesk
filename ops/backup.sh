#!/usr/bin/env bash
# Daily safety copy of the live database onto this Mac (in addition to Neon's own restore history).
#   ops/backup.sh            -> ~/beejaank-backups/beejaank-YYYY-MM-DD-HHMM.dump (keeps the newest 30)
# Needs: pg_dump 16+ (brew install libpq; the PATH line below finds it)
# and BEEJAANK_DB_URL in ~/.beejaank-admin, in libpq form (Neon "Connection string", pooling OFF):
#   BEEJAANK_DB_URL='postgresql://user:password@ep-....ap-southeast-1.aws.neon.tech/neondb?sslmode=require'
# Restore into an empty database:  pg_restore --no-owner -d "$TARGET_URL" <file>.dump
# These files contain customer data: keep this Mac's disk encrypted (FileVault) and never upload them anywhere.
set -euo pipefail
export PATH="/opt/homebrew/opt/libpq/bin:/usr/local/opt/libpq/bin:$PATH"   # brew's libpq is keg-only
[ -f "$HOME/.beejaank-admin" ] && . "$HOME/.beejaank-admin"
: "${BEEJAANK_DB_URL:?set BEEJAANK_DB_URL in ~/.beejaank-admin}"
dir="$HOME/beejaank-backups"; mkdir -p "$dir"; chmod 700 "$dir"
file="$dir/beejaank-$(date +%Y-%m-%d-%H%M).dump"
pg_dump --format=custom --no-owner --dbname="$BEEJAANK_DB_URL" --file="$file"
chmod 600 "$file"
pg_restore --list "$file" > /dev/null   # proves the file is readable
ls -1t "$dir"/beejaank-*.dump | tail -n +31 | xargs -r rm -f
echo "backup ok: $file ($(du -h "$file" | cut -f1))"
