#!/bin/bash
# Installe l'APK dans l'émulateur, la lance et prend des captures.
set -x
OUT=captures-emulateur; mkdir -p $OUT
adb install -r app.apk || exit 1
adb shell pm grant fr.foyer.plantes android.permission.POST_NOTIFICATIONS || true
adb logcat -c
adb shell am start -n fr.foyer.plantes/.MainActivity
sleep 20
adb exec-out screencap -p > $OUT/01-lancement.png
tap_desc() { # touche l'élément dont le texte ou la description contient $1
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml ui.xml >/dev/null
  b=$(python3 - "$1" <<'PY'
import re,sys
x=open('ui.xml',encoding='utf-8').read()
for n in re.findall(r'<node [^>]*>',x):
    if sys.argv[1] in n:
        m=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)
        if m:
            a,b,c,d=map(int,m.groups());print((a+c)//2,(b+d)//2);break
PY
)
  echo "tap $1 -> $b"; [ -n "$b" ] && adb shell input tap $b
}
tap_desc "Réglages"; sleep 3
adb exec-out screencap -p > $OUT/02-reglages.png
adb shell input keyevent KEYCODE_BACK; sleep 2
adb exec-out screencap -p > $OUT/03-retour.png
# Vérifie que l'appli tourne toujours après le retour (fermeture de la fenêtre, pas de l'app)
adb shell pidof fr.foyer.plantes > $OUT/processus.txt || echo "app arrêtée" > $OUT/processus.txt
# Rappel quotidien : lance le travail de rappel tout de suite
adb shell cmd jobscheduler run -f fr.foyer.plantes 0 || true
sleep 3
adb shell cmd notification post -h >/dev/null 2>&1 || true
adb shell dumpsys notification --noredact | grep -E "fr.foyer.plantes|android.title|android.text" | head -20 > $OUT/notifications.txt || true
adb logcat -d | grep -E "FATAL|AndroidRuntime|chromium.*(Uncaught|Error)|fr.foyer.plantes" | head -80 > $OUT/logcat.txt
exit 0
