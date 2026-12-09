#!/bin/bash
# Update Prices (Mac). Double-click in Finder.
# Asks for the price list (.indd) and the export, checks both are on this computer, then has InDesign:
#   open the list -> update-prices.jsx -> validate-pricelist.jsx -> save a NEW .indd + PDF to Output/
# The original .indd is not changed. See README.md, "Mac launchers".

DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=Contents/automation/launcher-common.sh
source "$DIR/Contents/automation/launcher-common.sh"

ct_require_indesign || exit 1

LIST_FILE=$(osascript - "$DIR/Output" <<'APPLESCRIPT'
on run argv
  try
    set f to choose file with prompt "Select the price list to update (.indd)" of type {"indd", "com.adobe.indesign-document"} default location (POSIX file (item 1 of argv))
    return POSIX path of f
  on error number -128
    return ""
  end try
end run
APPLESCRIPT
)
if [ -z "$LIST_FILE" ]; then
  echo "Cancelled."
  exit 0
fi

EXPORT_FILE=$(osascript - "$DIR/Contents/data" <<'APPLESCRIPT'
on run argv
  try
    set f to choose file with prompt "Select the price export to update from" of type {"txt", "public.plain-text"} default location (POSIX file (item 1 of argv))
    return POSIX path of f
  on error number -128
    return ""
  end try
end run
APPLESCRIPT
)
if [ -z "$EXPORT_FILE" ]; then
  echo "Cancelled."
  exit 0
fi

ct_require_local_file "$LIST_FILE" "the price list" || exit 1
ct_require_local_file "$EXPORT_FILE" "the export" || exit 1

echo "Updating $LIST_FILE"
echo "  from $EXPORT_FILE ..."
ct_run_in_indesign "$DIR/Contents/automation/run-update.jsx" "$LIST_FILE" "$EXPORT_FILE"
