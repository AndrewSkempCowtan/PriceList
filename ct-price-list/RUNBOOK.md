# Runbook: Collection Price List

Short checklist. See `README.md` for what each script does and for troubleshooting.

All scripts are run in InDesign with **File › Scripts › Browse…**, opening the script from `ct-price-list/Scripts to run/`.

## One-time setup (per machine)
1. Install Adobe InDesign and the **Optima LT Std** fonts.
2. Clone this repo to your computer. Run `git lfs install` once if Git LFS is new on the machine.
3. Keep the repo on the local disk. If it sits in OneDrive, set the `ct-price-list` folder to **Always keep on this device**.
4. Optional: open `Contents/templates/Jane Churchill Fabric Price List Template.idml` and **File › Save As › InDesign Template (.indt)** into `Contents/templates/`.

## New collection
1. Get the latest export and save it **on your computer** as `Contents/data/USpricelist.txt` (Canada: `Contents/data/CADpricelist.txt`). Online-only, emailed or SharePoint copies cannot be read.
2. Edit `Contents/config.json`: set `collection.name` and `collection.patterns` (e.g. `"J0319-J0359, J0069, J896F"`). For a different brand or type, also change `brand`/`type` and rename the first text frame to `!#!<Brand>-<Type>`.
3. Open a fresh copy of the template (`.idml` or `.indt`).
4. Click into the first column so the cursor blinks, then run `build.jsx`.
5. Choose the country. No options dialog appears because the frame is named.
6. Read the summary: products placed, pages added, any skipped export lines.
7. Run `validate-pricelist.jsx` and select the same export. It should report **PASS**.
8. **File › Export › Adobe PDF (Print)** to `Output/<Brand> <Season> Price List.pdf`.
9. Compare with `Contents/reference/` and upload to SharePoint.

## Price update (prices only)
1. Save the new export on your computer as `Contents/data/USpricelist.txt` or `Contents/data/CADpricelist.txt`.
2. Open the existing list and run `update-prices.jsx`.
3. Select the export in the file picker (it opens in `Contents/data/`). Check the confirmation shows US or Canadian prices as expected, then choose **Yes**.
4. Read the summary. Patterns not found in the export are set to `NA` and listed.
5. Run `validate-pricelist.jsx` with the same export, then export to PDF.

## Canada
Save the Canadian export as `Contents/data/CADpricelist.txt` and choose **Canada (CA)** when the build asks for the country, or select `Contents/data/CADpricelist.txt` when updating prices. Prices are read from `CADSELL`. Alternatively, build the US list, save a copy, and run `update-prices.jsx`, selecting `Contents/data/CADpricelist.txt`.
