#!/usr/bin/env bash
# Do thoi gian khoi dong nguoi (cold start) cua 2 ban baseline/optimized bang `am start -W`.
# Moi vong: force-stop -> drop cache app -> am start -W -> ghi TotalTime (ms).
# 1 luot lam nong moi ban (khong ghi), sau do N luot, xen ke thu tu base/opt moi vong.
# Dung: scripts/measure_cold_start.sh [so_luot=10] [file_csv]
set -euo pipefail
N=${1:-10}
OUT=${2:-docs/data/cold_start_$(date +%Y%m%d_%H%M%S).csv}
ACT=com.example.apptaichinh.MainActivity
BASE=com.example.apptaichinh.base
OPT=com.example.apptaichinh.opt
COMMIT=$(git rev-parse --short HEAD)
DEVICE="$(adb shell getprop ro.product.model | tr -d '\r') / Android $(adb shell getprop ro.build.version.release | tr -d '\r')"

launch() { # $1=package -> in TotalTime
  adb shell am force-stop "$1"
  sleep 1
  adb shell am start -W -n "$1/$ACT" | tr -d '\r' | awk -F': ' '/TotalTime/{print $2}'
  sleep 2
}

echo "# commit=$COMMIT device=$DEVICE runs=$N date=$(date -Iseconds)" > "$OUT"
echo "run,order,variant,total_time_ms" >> "$OUT"
launch $BASE >/dev/null; launch $OPT >/dev/null   # lam nong
for i in $(seq 1 "$N"); do
  if (( i % 2 )); then order="base_first"; list="$BASE $OPT"; else order="opt_first"; list="$OPT $BASE"; fi
  for p in $list; do
    v=$([[ $p == "$BASE" ]] && echo baseline || echo optimized)
    echo "$i,$order,$v,$(launch "$p")" >> "$OUT"
  done
done
adb shell am force-stop $BASE; adb shell am force-stop $OPT
echo "Da ghi: $OUT"
python3 - "$OUT" <<'PY'
import csv,sys,statistics as st
rows=[r for r in csv.reader(l for l in open(sys.argv[1]) if not l.startswith('#'))][1:]
for v in ("baseline","optimized"):
    xs=[int(r[3]) for r in rows if r[2]==v]
    print(f"{v}: n={len(xs)} trung_vi={st.median(xs)} ms (min {min(xs)} - max {max(xs)})")
PY
