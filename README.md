# Collection Price List

Per-collection price list (e.g. Jane Churchill Fall 2026). `CTPriceGuide_v3.jsx` shows a "Price List Options" dialog (brand, type, country of origin on/off) and fills the text frame the cursor is in. It uses the same layout engine as the Price Guide.

**Known gap:** the script filters by brand and type only. The data file has no collection column, so a collection list needs either a trimmed data file or a pattern filter added to the script. The Fall 2026 sample covers J0319 to J0359 plus J0069 (42 patterns); brand + type alone returns 285 Jane Churchill fabrics.

## Contents

**Active scripts**
- `scripts/CTPriceGuide_v3.jsx`
- `scripts/CTPriceGuide_UpdatePrices.jsx`

**Older versions** (Edmond's `_Archive` folder, kept for reference)
- `scripts/archive/CTPriceGuide_v2.jsx`
- `scripts/archive/CTPriceGuide_2025-05-15.jsx`

**Sample data**
- `sample-data/pricelist_US.txt`

**Sample output**
- `sample-output/Jane Churchill Fall 2026 Price List v2.pdf`

`templates/` is empty: drop the InDesign `.indd` template(s) and assets here.

## How Edmond ran it

1. Open the Price List `.indd` template.
2. Click into the main text frame.
3. Run `CTPriceGuide_v3.jsx`, choose brand and type, origin = No.
4. Review, export PDF, upload to SharePoint.

## Still needed

- Price List `.indd` template
- `Sunbrella.indd`
- `Complete.jsx` (optional)
- How Edmond narrowed the data to one collection

## Notes

- These are InDesign ExtendScript (`.jsx`) files and only run inside Adobe InDesign.
- File paths inside the scripts point at Edmond's machine (`~/Cowtan Sync/`, `Public/...`, his OneDrive). On another machine the scripts ask you to pick each file.
