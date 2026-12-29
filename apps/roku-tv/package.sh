#!/usr/bin/env bash
set -euo pipefail

# Packages the Wooplio Roku TV channel into wooplio-roku.zip
# ready for Roku Developer Mode sideloading (http://<ROKU_IP>) or Channel Store submission.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_FILE="${SCRIPT_DIR}/wooplio-roku.zip"

rm -f "${OUT_FILE}"

cd "${SCRIPT_DIR}"
FILES=("manifest" "source" "components")
if [ -d "images" ]; then
  FILES+=("images")
fi

zip -r "${OUT_FILE}" "${FILES[@]}" -x "*.DS_Store" "*__MACOSX*"

echo "Created Roku package: ${OUT_FILE}"
echo "Sideload via: http://<ROKU_IP> (Developer Mode) or curl --digest -u rokudev:<PASS> -F 'mysubmit=Install' -F 'archive=@${OUT_FILE}' http://<ROKU_IP>/plugin_install"
