#!/usr/bin/env bash
# H3 – Do "khung hinh thua" khi man hinh dung yen (idle) cua 2 ban baseline/optimized.
# Moi vong: force-stop -> mo man hinh chinh -> cho on dinh -> reset gfxinfo -> dung yen W giay
#   -> doc so khung hinh da ve (Total frames rendered), so khung giat (Janky frames)
#   va thoi gian CPU cua tien trinh (utime+stime trong /proc/<pid>/stat, don vi tick = 10 ms).
# Nguoi dung khong cham may trong luc do. N vong, xen ke thu tu base/opt moi vong.
# Dung: scripts/measure_idle_frames.sh [so_vong=6] [giay_dung_yen=10] [file_csv]
set -euo pipefail
N=${1:-6}
W=${2:-10}
OUT=${3:-docs/data/idle_frames_$(date +%Y%m%d_%H%M%S).csv}
ACT=com.example.apptaichinh.MainActivity
BASE=com.example.apptaichinh.base
OPT=com.example.apptaichinh.opt
COMMIT=$(git rev-parse --short HEAD)
DEVICE="$(adb shell getprop ro.product.model | tr -d '\r') / Android $(adb shell getprop ro.build.version.release | tr -d '\r')"
apk_sha() { local path; path=$(adb shell pm path "$1" | tr -d '\r' | sed 's/package://'); adb shell sha256sum "$path" | cut -c1-16; }
batt() { adb shell dumpsys battery | tr -d '\r' | awk '/^ *level:/{l=$2} /temperature:/{t=$2} END{printf "pin=%s%% nhiet_do=%.1fC", l, t/10}'; }
cpu_ticks() { adb shell cat "/proc/$1/stat" | tr -d '\r' | awk '{print $14+$15}'; }

measure() { # $1=package -> "frames,janky,cpu_ms"
  adb shell am force-stop "$1"; sleep 1
  adb shell am start -W -n "$1/$ACT" >/dev/null
  sleep 4                                   # cho hieu ung mo man hinh/tai du lieu xong
  local pid; pid=$(adb shell pidof "$1" | tr -d '\r')
  adb shell dumpsys gfxinfo "$1" reset >/dev/null
  local c0; c0=$(cpu_ticks "$pid")
  sleep "$W"
  local c1; c1=$(cpu_ticks "$pid")
  local g; g=$(adb shell dumpsys gfxinfo "$1" | tr -d '\r')
  local frames janky
  frames=$(echo "$g" | awk -F': ' '/Total frames rendered/{print $2; exit}')
  janky=$(echo "$g" | awk -F': ' '/Janky frames:/{split($2,a," "); print a[1]; exit}')
  echo "$frames,$janky,$(( (c1 - c0) * 10 ))"
}

adb shell svc power stayon usb >/dev/null 2>&1 || true
echo "# head=$COMMIT device=$DEVICE vong=$N dung_yen=${W}s date=$(date -Iseconds) apk_sha_base=$(apk_sha $BASE) apk_sha_opt=$(apk_sha $OPT) truoc: $(batt)" > "$OUT"
echo "run,order,variant,frames,janky,cpu_ms" >> "$OUT"
measure $BASE >/dev/null; measure $OPT >/dev/null   # lam nong (khong ghi)
for i in $(seq 1 "$N"); do
  if (( i % 2 )); then order="base_first"; list="$BASE $OPT"; else order="opt_first"; list="$OPT $BASE"; fi
  for p in $list; do
    v=$([[ $p == "$BASE" ]] && echo baseline || echo optimized)
    echo "$i,$order,$v,$(measure "$p")" >> "$OUT"
  done
done
adb shell am force-stop $BASE; adb shell am force-stop $OPT
echo "# sau: $(batt)" >> "$OUT"
echo "Da ghi: $OUT"
python3 - "$OUT" <<'PY'
import csv,sys,statistics as st
rows=[r for r in csv.reader(l for l in open(sys.argv[1]) if not l.startswith('#'))][1:]
for v in ("baseline","optimized"):
    for k,name in ((3,"khung_hinh"),(5,"cpu_ms")):
        xs=[int(r[k]) for r in rows if r[2]==v]
        print(f"{v} {name}: n={len(xs)} trung_vi={st.median(xs)} (min {min(xs)} - max {max(xs)})")
PY
