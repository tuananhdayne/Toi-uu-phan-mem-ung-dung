#!/usr/bin/env bash
# H1 (thay Macrobenchmark vi ColorOS/OplusHans dong bang tien trinh instrumentation):
# dat trang thai bien dich bang `cmd package compile` roi do cold start bang `am start -W`.
#   base_none: base, -m verify        opt_none: opt (R8), -m verify
#   opt_bp:    opt, cai Baseline Profile qua ProfileInstallReceiver + -m speed-profile
# Moi vong: 3 cau hinh (thu tu xoay vong); moi cau hinh: dat bien dich -> 1 lan lam nong -> K lan do.
# Dung: scripts/measure_h1_compile.sh [vong=5] [lan=6] [csv]
set -uo pipefail
R=${1:-5}; K=${2:-6}; OUT=${3:-docs/data/h1_compile_$(date +%Y%m%d_%H%M%S).csv}
P=com.example.apptaichinh; ACT=$P.MainActivity
batt() { adb shell dumpsys battery | tr -d '\r' | awk '/^ *level:/{l=$2} /temperature:/{t=$2} END{printf "pin=%s%% nhiet_do=%.1fC", l, t/10}'; }
apk_sha() { local p; p=$(adb shell pm path "$1" | tr -d '\r' | sed 's/package://'); adb shell sha256sum "$p" | cut -c1-16; }
status() { adb shell dumpsys package dexopt | tr -d '\r' | grep -A3 "\[$1\]" | grep -m1 -oE "status=[a-z-]+"; }
setmode() { # $1=pkg $2=none|bp
  adb shell am force-stop "$1"
  if [[ $2 == bp ]]; then
    adb shell am broadcast -a androidx.profileinstaller.action.INSTALL_PROFILE "$1/androidx.profileinstaller.ProfileInstallReceiver" >/dev/null
    sleep 2; adb shell cmd package compile -f -m speed-profile "$1" >/dev/null
  else
    adb shell cmd package compile -f -m verify "$1" >/dev/null
  fi
}
launch() { adb shell am force-stop "$1"; sleep 1; adb shell am start -W -n "$1/$ACT" | tr -d '\r' | awk -F': ' '/TotalTime/{print $2}'; sleep 2; }
adb shell svc power stayon usb
echo "# head=$(git rev-parse --short HEAD) device=$(adb shell getprop ro.product.model|tr -d '\r') sha_base=$(apk_sha $P.base) sha_opt=$(apk_sha $P.opt) vong=$R lan=$K date=$(date -Iseconds) truoc: $(batt)" > "$OUT"
echo "round,config,dexopt_status,run,total_time_ms" >> "$OUT"
CFGS=("base none" "opt none" "opt bp")
for r in $(seq 1 "$R"); do
  for k in 0 1 2; do
    c=(${CFGS[$(( (k + r - 1) % 3 ))]}); pkg=$P.${c[0]}; m=${c[1]}
    setmode "$pkg" "$m"; st=$(status "$pkg")
    launch "$pkg" >/dev/null
    for i in $(seq 1 "$K"); do echo "$r,${c[0]}_$m,$st,$i,$(launch "$pkg")" >> "$OUT"; done
  done
  echo "# sau vong $r: $(batt)" >> "$OUT"
done
adb shell svc power stayon false
python3 - "$OUT" <<'PY'
import csv,sys,statistics as st
rows=[r for r in csv.reader(l for l in open(sys.argv[1]) if not l.startswith('#'))][1:]
for c in ("base_none","opt_none","opt_bp"):
    xs=[int(r[4]) for r in rows if r[1]==c and r[4]]
    sts=sorted({r[2] for r in rows if r[1]==c})
    print(f"{c}: n={len(xs)} trung_vi={st.median(xs)} (min {min(xs)} - max {max(xs)}) dexopt={sts}")
PY
