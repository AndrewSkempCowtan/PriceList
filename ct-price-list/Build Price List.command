#!/bin/bash
# Build Price List (Mac). Double-click in Finder.
# Asks for the country, checks the export is on this computer, then has InDesign:
#   open a fresh copy of the template -> build.jsx -> validate-pricelist.jsx -> save .indd + PDF to Output/
# See README.md, "Mac launchers".

DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=Contents/automation/launcher-common.sh
source "$DIR/Contents/automation/launcher-common.sh"

ct_require_indesign || exit 1

CHOICE=$(osascript \
  -e 'set c to choose from list {"United States (US)", "Canada (CA)"} with title "Build Price List" with prompt "Which country?" default items {"United States (US)"}' \
  -e 'if c is false then return ""' \
  -e 'return item 1 of c')
if [ -z "$CHOICE" ]; then
  echo "Cancelled."
  exit 0
fi
case "$CHOICE" in
  *CA*) REGION="CA" ;;
  *)    REGION="US" ;;
esac

# The export for that country, from Contents/config.json (or config.local.json), must be stored locally.
DATA_FILE="$(ct_config_data_path "$REGION")"
if [ -z "$DATA_FILE" ]; then
  ct_alert "Contents/config.json has no data file for $REGION."
  exit 1
fi
ct_require_local_file "$DATA_FILE" "the $REGION export" || exit 1

echo "Building the $REGION price list from $DATA_FILE ..."
ct_run_in_indesign "$DIR/Contents/automation/run-build.jsx" "$REGION"
