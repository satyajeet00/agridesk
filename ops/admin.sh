#!/usr/bin/env bash
# Founder operations against the live API.
#   ops/admin.sh paid  <shop-login-email> [days=30]     record a UPI/cash payment (extends the plan)
#   ops/admin.sh reset <login-email> <new-password>     reset a forgotten password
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
  paid)  [ $# -ge 2 ] || { echo "usage: $0 paid <email> [days]"; exit 1; }
         call extend-plan "$(python3 -c 'import json,sys; print(json.dumps({"email":sys.argv[1],"days":int(sys.argv[2])}))' "$2" "${3:-30}")" ;;
  reset) [ $# -eq 3 ] || { echo "usage: $0 reset <email> <new-password>"; exit 1; }
         call reset-password "$(json email "$2" newPassword "$3")" ;;
  *)     sed -n '2,6p' "$0"; exit 1 ;;
esac
