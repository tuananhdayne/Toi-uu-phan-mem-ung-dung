#!/usr/bin/env bash
# Ablation H3: so 2 APK cung package (.opt), cung R8, chi khac co OPT_COMPOSE_TUNING.
# Moi khoi: cai APK -> do N lan "dung yen W giay" (khung hinh + CPU), xen ke 2 APK theo khoi.
# Dung: scripts/measure_idle_ablation.sh <apk_full> <apk_nocompose> [khoi=3] [lan_moi_khoi=2] [W=10] [csv]
set -euo pipefail
FULL=$1; NOC=$2; B=${3:-3}; K=${4:-2}; W=${5:-10}
OUT=${6:-docs/data/idle_ablation_$(date +%Y%m%d_%H%M%S).csv}
PKG=com.example.apptaichinh.opt; ACT=com.example.apptaichinh.MainActivity
batt() { adb shell dumpsys battery | tr -d '\r' | awk '/^ *level:/{l=$2} /temperature:/{t=$2} END{printf "pin=%s%% nhiet_do=%.1fC", l, t/10}'; }
cpu_ticks() { adb shell cat "/proc/$1/stat" | tr -d '\r' | awk '{print $14+$15}'; }
measure() {
  adb shell am force-stop $PKG; sleep 1
  adb shell am start -W -n "$PKG/$ACT" >/dev/null; sleep 4
  local pid; pid=$(adb shell pidof $PKG | tr -d '\r')
  adb shell dumpsys gfxinfo $PKG reset >/dev/null
  local c0; c0=$(cpu_ticks "$pid"); sleep "$W"; local c1; c1=$(cpu_ticks "$pid")
  local f; f=$(adb shell dumpsys gfxinfo $PKG | tr -d '\r' | awk -F': ' '/Total frames rendered/{print $2; exit}')
  echo "$f,$(( (c1 - c0) * 10 ))"
}
adb shell svc power stayon usb >/dev/null 2>&1 || true
echo "# head=$(git rev-parse --short HEAD) device=$(adb shell getprop ro.product.model | tr -d '\r') sha_full=$(sha256sum "$FULL"|cut -c1-16) sha_nocompose=$(sha256sum "$NOC"|cut -c1-16) khoi=$B lan=$K W=${W}s date=$(date -Iseconds) truoc: $(batt)" > "$OUT"
echo "block,variant,run,frames,cpu_ms" >> "$OUT"
for b in $(seq 1 "$B"); do
  if (( b % 2 )); then order="nocompose full"; else order="full nocompose"; fi
  for v in $order; do
    apk=$([[ $v == full ]] && echo "$FULL" || echo "$NOC")
    adb install -r "$apk" >/dev/null
    measure >/dev/null   # lam nong sau khi cai
    for r in $(seq 1 "$K"); do echo "$b,$v,$r,$(measure)" >> "$OUT"; done
  done
done
adb shell am force-stop $PKG
echo "# sau: $(batt)" >> "$OUT"
python3 - "$OUT" <<'PY'
import csv,sys,statistics as st
rows=[r for r in csv.reader(l for l in open(sys.argv[1]) if not l.startswith('#'))][1:]
for v in ("nocompose","full"):
    for k,n in ((3,"khung_hinh"),(4,"cpu_ms")):
        xs=[int(r[k]) for r in rows if r[1]==v]
        print(f"{v} {n}: n={len(xs)} trung_vi={st.median(xs)} (min {min(xs)} - max {max(xs)})")
PY
