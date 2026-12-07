#!/usr/bin/env bash
# Founder operations against the live API.
#   ops/admin.sh paid  <owner-mobile> [days=30]         record a UPI/cash payment (extends the plan)
#   ops/admin.sh reset <mobile> <new-password>          reset a forgotten password
# <mobile> is the 10-digit login number (an email also works for older accounts).
# Needs BEEJAANK_API (e.g. https://api.beejaank.in) and BEEJAANK_ADMIN_TOKEN, either exported
# or in ~/.beejaank-admin (two lines: BEEJAANK_API=... and BEEJAANK_ADMIN_TOKEN=...). Never commit the token.
set -euo pipefail
[ -f "$HOME/.beejaank-admin" ] && . "$HOME/.beejaank-admin"
: "${BEEJAANK_API:?set BEEJAANK_API}"; : "${BEEJAANK_ADMIN_TOKEN:?set BEEJAANK_ADMIN_TOKEN}"

json() { python3 -c 'import json,sys; a=sys.argv[1:]; print(json.dumps(dict(zip(a[::2], a[1::2]))))' "$@"; }
call() {
  curl -sS -X POST "$BEEJAANK_API/api/admin/$1" -H "Content-Type: application/json" \
       -H "X-Admin-Token: $BEEJAANK_ADMIN_TOKEN" --data-binary "$2" -w "\nHTTP %{http_code}\n"
}

case "${1:-}" in
  paid)  [ $# -ge 2 ] || { echo "usage: $0 paid <mobile> [days]"; exit 1; }
         call extend-plan "$(python3 -c 'import json,sys; print(json.dumps({"login":sys.argv[1],"days":int(sys.argv[2])}))' "$2" "${3:-30}")" ;;
  reset) [ $# -eq 3 ] || { echo "usage: $0 reset <mobile> <new-password>"; exit 1; }
         call reset-password "$(json login "$2" newPassword "$3")" ;;
  *)     sed -n '2,7p' "$0"; exit 1 ;;
esac
