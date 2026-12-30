#!/usr/bin/env bash
# Native PostgreSQL alternative for Linux machines with PostgreSQL 16.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
root="$PWD/.local"
mkdir -p "$root"
export PATH="/usr/lib/postgresql/16/bin:$PATH"
export DB_USER=prep
export DB_URL=jdbc:postgresql://127.0.0.1:55439/prep
export PORT=18088
cluster="$root/pg"
if [[ ${1:-start} == stop ]]; then
 for name in ui api; do
   if [[ -s "$root/$name.pid" ]]; then
    pid=$(cat "$root/$name.pid")
    if [[ "$(readlink "/proc/$pid/cwd" || true)" == "$PWD/"* ]]; then kill "$pid"; fi
   fi
 done
 pg_ctl -D "$cluster" stop -m fast
 exit
fi
if [[ ! -s "$root/key" ]]; then openssl rand -hex 24 >"$root/key"; fi
export DB_PASSWORD="$(cat "$root/key")"
export PGPASSWORD="$DB_PASSWORD"
if [[ ! -s "$cluster/PG_VERSION" ]]; then
 initdb -D "$cluster" -U prep --pwfile="$root/key" --auth=scram-sha-256 --encoding=UTF8
fi
if ! pg_ctl -D "$cluster" status >/dev/null; then
 pg_ctl -D "$cluster" -l "$root/postgres.log" -o "-k '' -p 55439 -h 127.0.0.1" start
fi
if ! psql -h 127.0.0.1 -p 55439 -U prep postgres -Atc "select 1 from pg_database where datname='prep'" | grep -qx 1; then
 createdb -h 127.0.0.1 -p 55439 -U prep prep
fi
if [[ ! -x frontend/node_modules/.bin/ng ]]; then (cd frontend && npm ci); fi
if [[ ! -f backend/target/hub-1.0.0.jar || -n "$(find backend/src/main backend/pom.xml -newer backend/target/hub-1.0.0.jar -print -quit)" ]]; then
 (cd backend && mvn -B package)
fi
wait_for(){
 for _ in {1..90};do
  if ! kill -0 "$1" 2>/dev/null; then tail -30 "$3";exit 1;fi
  if curl --max-time 3 -fs "$2" >/dev/null; then return;fi
  sleep 1
 done
 tail -30 "$3";exit 1
}
if ! curl -sf http://127.0.0.1:18088/api/v1/questions?size=1 >/dev/null; then
 nohup java -jar backend/target/hub-1.0.0.jar >"$root/api.log" 2>&1 </dev/null &
 echo $! >"$root/api.pid"
 wait_for "$!" http://127.0.0.1:18088/actuator/health "$root/api.log"
fi
if [[ ${1:-start} == import ]]; then
 for file in question-bank/imports/{Frontend,Spring_Boot}_Interview_Tracker.xlsx;do
  [[ -f "$file" ]] || continue
  curl --fail-with-body -sS -F "file=@$file" http://127.0.0.1:18088/api/v1/imports/excel/preview >"$root/preview.json"
  id=$(node -e 'const b=require("./.local/preview.json");if(b.items.some(q=>q.issue&&q.issue!=="Duplicate"))throw Error("Review workbook in the UI first");console.log(b.id)')
  curl --fail-with-body -sS -H "Content-Type: application/json" -d '{}' "http://127.0.0.1:18088/api/v1/imports/$id/confirm"
 done
fi
sed "s/:8080/:$PORT/" frontend/proxy.json >frontend/proxy.native.json
if ! curl -fs http://127.0.0.1:4200 >/dev/null; then
 (cd frontend && exec node node_modules/@angular/cli/bin/ng.js serve --host 127.0.0.1 --port 4200 --proxy-config proxy.native.json) >"$root/ui.log" 2>&1 </dev/null &
 echo $! >"$root/ui.pid"
 wait_for "$!" http://127.0.0.1:4200 "$root/ui.log"
fi
echo "Open http://127.0.0.1:4200"
