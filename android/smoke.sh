#!/usr/bin/env bash
# Opens both APKs on an emulator and takes screenshots; fails if either app crashes. Used by .github/workflows/android.yml.
# bash android/smoke.sh <dir with the APKs> <dir for screenshots>
set -uo pipefail
APK=$1; OUT=$2; mkdir -p "$OUT"
WEB=$(ls "$APK"/Synergym-[0-9]*.apk); LOCAL=$(ls "$APK"/Synergym-Local-*.apk)
adb wait-for-device
for s in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $s 0; done
# Chrome's first-run screens would sit in front of the wrapped site
adb shell am set-debug-app --persistent com.android.chrome
adb shell 'echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb install -r "$WEB" && adb install -r "$LOCAL" || exit 1
adb shell pm list packages | grep -E 'app.synergym|com.android.chrome' | tee "$OUT/packages.txt"
fail=0
open_app() { # package, name, seconds
  adb logcat -c
  adb shell monkey -p "$1" -c android.intent.category.LAUNCHER 1 >/dev/null
  sleep "$3"
  adb exec-out screencap -p > "$OUT/$2.png"
  adb logcat -d > "$OUT/$2-logcat.txt"
  grep -E 'Capacitor/Console|chromium.*CONSOLE' "$OUT/$2-logcat.txt" > "$OUT/$2-console.txt" || true
  if ! adb shell pidof "$1" >/dev/null; then echo "::error::$2 is not running after launch"; grep -E 'FATAL|AndroidRuntime' -A20 "$OUT/$2-logcat.txt" | head -60; fail=1; fi
  if grep -q 'FATAL EXCEPTION' "$OUT/$2-logcat.txt"; then echo "::error::$2 crashed"; fail=1; fi
}
open_app app.synergym.bundled local 25
# the bundled app keeps working with no connection
adb shell svc wifi disable; adb shell svc data disable
adb shell am force-stop app.synergym.bundled
open_app app.synergym.bundled local-offline 15
adb shell svc wifi enable; adb shell svc data enable
sleep 5
adb shell am force-stop app.synergym.bundled
open_app app.synergym web 40
adb shell dumpsys activity activities | grep -E 'topResumedActivity|ResumedActivity' | head -3 | tee "$OUT/web-activity.txt"
# what happened, in the job log (its artifacts aren't always reachable): Android's activity log and small screenshots
for n in local local-offline web; do
  echo "::group::$n: activities and errors"
  grep -E 'ActivityTaskManager: (START|Displayed)|ActivityManager: (Start proc|Process .* has died)|TrustedWebActivity|TwaLauncher|LauncherActivity|Capacitor/Console|chromium.*CONSOLE|FATAL|AndroidRuntime' "$OUT/$n-logcat.txt" | cut -c1-300 | tail -80
  echo "::endgroup::"
  echo "SHOT $n $(convert "$OUT/$n.png" -resize 360x -quality 55 jpg:- | base64 -w0)"
done
exit $fail
