# Runbook: Collection Price List

## One-time setup (per machine)
1. Install Adobe InDesign and the **Optima LT Std** fonts.
2. Clone this repo. Run `git lfs install` once if Git LFS is new on the machine.
3. Open `templates/Jane Churchill Fabric Price List Template.idml` in InDesign and **File › Save As › InDesign Template (.indt)** into `templates/`.
4. In InDesign, open **Window › Utilities › Scripts**, right-click *User* › *Reveal in Finder*, and add an alias to this repo's `scripts/` folder there.

## New collection
1. Get the latest export from Jane and save it as `data/pricelist_US.txt`.
2. Edit `config.json`: set `collection.name` and `collection.patterns` (e.g. `"J0319-J0359, J0069, J896F"`). For a different brand or type, also change `brand`/`type` and rename the first text frame to `!#!<Brand>-<Type>`.
3. Open the `.indt` template (opens as a new untitled document).
4. Click into the first column, then run `build.jsx`. No dialog appears because the frame is named.
5. Check: page count, no overset text (red + at the last frame), prices present, any `NA`.
6. **File › Export › Adobe PDF (Print)** to `output/<Brand> <Season> Price List.pdf`.
7. Compare with `reference/` and upload to SharePoint.

## Annual pricing (prices only)
1. Save the new export to `data/`.
2. Open the existing list, run `update-prices.jsx`, pick the new file.
3. Search the document for `NA` (patterns missing from the new file), then export.

## Canada
Set `"region": "CA"` in `config.json` (or `config.local.json`) and save the Canadian export as `data/pricelist_CA.txt`. The build reads prices from `CADSELL`. Alternatively: build the US list, save a copy, and run `update-prices.jsx` with the Canadian file.
