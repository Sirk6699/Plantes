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
center_of() { # centre de l'élément dont le texte ou la description contient $1
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml ui.xml >/dev/null; cp ui.xml $OUT/ui-dernier.xml
  python3 - "$1" <<'PY'
import re,sys
x=open('ui.xml',encoding='utf-8').read()
t=sys.argv[1];ns=re.findall(r'<node [^>]*>',x)
ex=[n for n in ns if f'text="{t}"' in n or f'content-desc="{t}"' in n]
for n in ex+[n for n in ns if t in n]:
    if True:
        m=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)
        if m:
            a,b,c,d=map(int,m.groups());print((a+c)//2,(b+d)//2);break
PY
}
SZ=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); W=${SZ%x*}; H=${SZ#*x}
# $2 $3 : position de secours en millièmes de l'écran si l'élément n'est pas trouvé
tap_desc() { b=$(center_of "$1"); [ -z "$b" ] && [ -n "$2" ] && b="$(( W * $2 / 1000 )) $(( H * $3 / 1000 ))"; echo "tap $1 -> $b"; [ -n "$b" ] && adb shell input tap $b; }
tap_desc "Réglages" 888 945; sleep 3
adb exec-out screencap -p > $OUT/02-reglages.png
# Personnalisation : thème Océan, mode sombre, très grand texte
tap_desc "Océan"; sleep 1; tap_desc "Sombre"; sleep 1
adb shell input swipe 540 1600 540 900 300; sleep 1
adb exec-out screencap -p > $OUT/02b-personnalisation.png
tap_desc "Très grande"; sleep 2
adb exec-out screencap -p > $OUT/02c-tres-grand-texte.png
tap_desc "Normale"; sleep 1
adb shell input keyevent KEYCODE_BACK; sleep 2
adb exec-out screencap -p > $OUT/03-retour.png
# Découvertes et Actualités : deux écrans différents
tap_desc "Découvertes" 296 945; sleep 2; adb exec-out screencap -p > $OUT/04-decouvertes.png
adb shell input keyevent KEYCODE_BACK; sleep 1
tap_desc "Actualités" 704 945; sleep 6; adb exec-out screencap -p > $OUT/05-actualites.png
adb shell input keyevent KEYCODE_BACK; sleep 1
# Appui long sur « À faire aujourd'hui » puis glisser au-dessus de « La découverte du jour »
from=$(center_of "faire aujourd"); to=$(center_of "La découverte du jour"); echo "glisser $from -> $to"
if [ -n "$from" ] && [ -n "$to" ]; then
  set -- $from $to
  adb shell input motionevent DOWN $1 $2; sleep 1.2
  adb exec-out screencap -p > $OUT/06-appui-long.png
  for i in 1 2 3 4 5 6 7 8; do adb shell input motionevent MOVE $1 $(( $2 + ($4 - 40 - $2) * i / 8 )); done
  adb shell input motionevent UP $1 $(( $4 - 40 ))
  sleep 1; adb exec-out screencap -p > $OUT/07-apres-deplacement.png
  tap_desc "Terminé"; sleep 1
fi
adb shell am force-stop fr.foyer.plantes; sleep 1
adb shell am start -n fr.foyer.plantes/.MainActivity; sleep 12
adb exec-out screencap -p > $OUT/08-relance-ordre-conserve.png
# Vérifie que l'appli tourne toujours après le retour (fermeture de la fenêtre, pas de l'app)
adb shell pidof fr.foyer.plantes > $OUT/processus.txt || echo "app arrêtée" > $OUT/processus.txt
# Rappel quotidien : lance le travail de rappel tout de suite
adb shell cmd jobscheduler run -f fr.foyer.plantes 0 || true
sleep 3
adb shell cmd notification post -h >/dev/null 2>&1 || true
adb shell dumpsys notification --noredact | grep -E "fr.foyer.plantes|android.title|android.text" | head -20 > $OUT/notifications.txt || true
adb logcat -d | grep -E "FATAL|AndroidRuntime|chromium.*(Uncaught|Error)|fr.foyer.plantes" | head -80 > $OUT/logcat.txt
exit 0
