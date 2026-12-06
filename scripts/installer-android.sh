#!/bin/bash
# Installe YOROI en version complete (release) sur le telephone Android branche en USB.
# Comme « Run » dans Xcode : pas de serveur, l'app marche seule, cable debranche.
# Usage : bash scripts/installer-android.sh
cd "$(dirname "$0")/.." || exit 1
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
APPAREIL=$("$ADB" devices | awk 'NR>1 && $2=="device" && $1 !~ /^emulator/ {print $1; exit}')
if [ -z "$APPAREIL" ]; then
  echo "Aucun telephone branche. Branche-le, deverrouille-le, accepte le debogage USB, puis relance."
  exit 1
fi
echo "Telephone trouve : $APPAREIL"
cd android && ./gradlew app:assembleRelease -x lint -x test || exit 1
cd ..
APK=android/app/build/outputs/apk/release/app-release.apk
echo "Installation : touche Installer sur le telephone si une fenetre s'ouvre."
if ! "$ADB" -s "$APPAREIL" install -r "$APK"; then
  echo "Signature differente : on enleve l'ancienne version, puis on reinstalle."
  "$ADB" -s "$APPAREIL" uninstall com.houari.yoroi
  "$ADB" -s "$APPAREIL" install "$APK" || exit 1
fi
"$ADB" -s "$APPAREIL" shell monkey -p com.houari.yoroi -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
echo "C'est fait : YOROI est ouverte sur ton telephone. Tu peux debrancher."
