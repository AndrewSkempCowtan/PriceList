# ct-price-list

Collection price list automation for Adobe InDesign. The scripts build a collection price list from the pipe-delimited Cowtan & Tout / Jane Churchill product exports, then check the finished document against the export.

## Keep the data on your computer

**The product exports must be saved on your own computer's disk, in `ct-price-list/data/`.** InDesign scripts can only read files that are physically on the machine. They cannot read files that live only in the cloud.

- Save the US export as `data/USpricelist.txt` and the Canadian export as `data/CADpricelist.txt`.
- If the repository folder is inside OneDrive (or another sync service), right-click each export and choose **Always keep on this device**. A file that shows a cloud icon is "online-only", and the script cannot read it.
- Do not run the build against a file in an email attachment, Teams, SharePoint or a browser download preview. Save a copy into `data/` first.
- When the file is in `data/` and stored locally, the build finds it automatically and does not show a file picker.

## What's here

| Path | What |
|---|---|
| `scripts/build.jsx` | Builds the price list in the open InDesign document. See [build.jsx](#buildjsx-build-the-price-list). |
| `scripts/validate-pricelist.jsx` | Checks a built or updated document against the export. It never changes the document. See [validate-pricelist.jsx](#validate-pricelistjsx-check-the-finished-document). |
| `scripts/update-prices.jsx` | Updates the prices in an existing list from a new export. Patterns missing from the export are changed to `NA`. See [update-prices.jsx](#update-pricesjsx-update-prices-only). |
| `common/config.jsx` | Shared helpers: the country dialog, data-file lookup and collection-pattern matching. |
| `config.json` | Brand, type, collection, region, data files and assets. |
| `config.local.example.json` | Example per-machine path overrides. Copy it to `config.local.json` when needed. |
| `templates/Jane Churchill Fabric Price List Template.idml` | Script-ready InDesign template for the Jane Churchill Fall 2026 collection. |
| `templates/assets/Sunbrella.indd` | Sunbrella logo, pasted under Sunbrella products. |
| `data/` | The product exports (kept locally, see above). |
| `fixtures/` | Test data. |
| `reference/` | Reference PDF for visual comparison. |
| `output/` | Exported PDFs, `build-debug.log` and `validation-report.txt`. |
| `legacy/` | The original scripts, kept for reference. |

## One-time setup

1. Install Adobe InDesign and the **Optima LT Std** fonts.
2. Keep this repository on your computer (not online-only) so InDesign can read the scripts and data.
3. Save the exports into `data/` as described in [Keep the data on your computer](#keep-the-data-on-your-computer).

### Running a script

Run the scripts straight from the repository with **File › Scripts › Browse…** in InDesign. Go to `ct-price-list/scripts/` and open the script (`build.jsx` or `validate-pricelist.jsx`). The scripts are not installed in the Scripts panel.

## build.jsx: build the price list

### What it does

1. Asks which country to build: **United States** or **Canada**.
2. Loads that country's export from `data/` (US: `data/USpricelist.txt`, Canada: `data/CADpricelist.txt`). If the file is not there, it asks you to pick one.
3. Works out the brand and type:
   - If the cursor is in a text frame named `!#!<Brand>-<Type>` (the template's first frame is `!#!Jane Churchill-Fabric`), it uses that and shows no further dialog. Country of origin is included.
   - Otherwise it shows **Price List Options**: include country of origin, brand and type.
4. Sorts the products by pattern name and keeps only:
   - the chosen brand and type;
   - for the brand and type in `config.json`, only the patterns in `collection.patterns`;
   - rows with a price (not blank or `$0`) and fabric contents;
   - SKUs that do not start with `P` (plus the script's existing skip rules for `8875`/`L8875`).
5. Lays out each product in the text frame: a pattern/price header, the colorways, contents, then width, repeat, weight, origin, finish, testing, qualities and coordinates. Products with many colorways are split across two columns. Sunbrella products get the Sunbrella logo and trademark line.
6. Applies the paragraph and character styles and tidies abbreviations (for example `Poly` → `Polyester`). Any style missing from the document is created.
7. **Adds pages as needed.** If the list does not fit, it adds a page after the last one, with a matching frame threaded to it, until nothing is overset.
8. Checks every price cell, and widens any cell whose price does not fit.
9. Shows a summary: how many products were placed, how many frames were used, how many pages were added, and any problems.

Lines in the export that are not product rows (for example an error message the export system wrote into the file) are skipped. They are listed in the summary and the log, because they usually mean the export dropped a record. Ask whoever runs the export to check it.

### How to use it

1. Make sure the export is saved locally in `data/` (see [Keep the data on your computer](#keep-the-data-on-your-computer)).
2. Check `config.json`: `brand`, `type` and `collection.patterns` (see [Collection filtering](#collection-filtering)).
3. Open a **fresh** copy of the template. Opening the `.idml`, or a `.indt` saved from it, gives an untitled document. Do not build into a document that already has products in it.
4. Click inside the first text frame so the cursor is blinking. Do not select the frame itself.
5. Choose **File › Scripts › Browse…** and open `scripts/build.jsx`.
6. Choose the country. If asked, choose the export file.
7. Wait for the **Price list build completed** message and read it.
8. Run **validate-pricelist.jsx** (below).
9. **File › Export › Adobe PDF (Print)** to `output/`, and compare with `reference/`.

Cancelling the country dialog or the file picker stops the build, and the document is not changed.

## validate-pricelist.jsx: check the finished document

### What it does

It compares the open document with the export you choose and reports:

- prices that do not match the export;
- price cells that are empty, contain `NA`, or are hidden because their text is overset;
- SKUs in the document that are not in the export;
- price cells with no matching pattern cell;
- leftover build markers such as `<Pattern>` or `<SKUs>`;
- text frames with overset text.

It only reads the document and never changes it. The full report is written to `output/validation-report.txt`.

### How to use it

1. Open the built (or price-updated) document in InDesign.
2. Choose **File › Scripts › Browse…** and open `scripts/validate-pricelist.jsx`.
3. Select **the same export** that was used for the build or the price update, from `data/`.
4. Read the result:
   - **PASS** means the structure and prices match the export.
   - **FAIL** means you should open `output/validation-report.txt` for details. The first 10 mismatched or hidden prices are listed by SKU.

## update-prices.jsx: update prices only

### What it does

It changes the prices in a list that `build.jsx` already made, and leaves the layout alone.

- It finds every price cell (each is labeled with its SKU) and looks the SKU up in the export.
- If the price is different, it replaces it. If the SKU isn't in the export, it sets the price to `NA`.
- It lists any SKU whose export price is `$0` or blank, and any export lines that aren't product rows.
- The whole update is a single undo step: **Edit › Undo** puts every price back.
- It writes the details, including every price change as old → new, to `output/update-prices-report.txt`.

### How to use it

1. Save the new export on your computer as `data/USpricelist.txt` or `data/CADpricelist.txt`.
2. Open the existing InDesign price list.
3. Choose **File › Scripts › Browse…** and open `scripts/update-prices.jsx`.
4. Choose the country. Confirm the export shown, or choose **No** to pick a different file.
5. Read the summary. Any `NA` prices are patterns missing from the new export.
6. Run `validate-pricelist.jsx` with the same export, then export to PDF.

## Configuration

### Data files

```json
"region": "US",
"data": {
  "US": "data/USpricelist.txt",
  "CA": "data/CADpricelist.txt"
}
```

Paths are relative to `ct-price-list/` unless they are absolute. To use a different path on one machine, copy `config.local.example.json` to `config.local.json` and change the entry there. Don't commit `config.local.json`. The path must still point to a file stored on that computer.

US exports use the `SELLPRICE` column and Canadian exports use `CADSELL`. The export must be pipe-delimited (`|`) and include at least `BNAME`, `Type`, `Pattern`, `SELLPRICE` or `CADSELL`, `C1`, `FAB1`, `WIDTH`, `FIN1`, `TEST1`, `QLT1` and `COORDINATE`. `DESC111` is used for sorting.

### Collection filtering

`collection.patterns` takes comma-separated exact patterns and ranges:

```json
"patterns": "J0319-J0359, J0069, J896F"
```

The filter applies only when building the `brand` and `type` set in `config.json`. An empty value builds every pattern for that brand and type. For a different brand or type, change `brand`/`type` and rename the first text frame to `!#!<Brand>-<Type>`.

### Sunbrella logo

The build copies the logo from `templates/assets/Sunbrella.indd`, which must contain a text frame named `logo`. To use another file, set `assets.sunbrellaLogo` in `config.json` or `config.local.json`.

## Troubleshooting

Every build writes a step-by-step log to `output/build-debug.log`. If the build fails, the last lines show the step and the product it was on. If `output/` cannot be written to, the log goes to `ct-price-list-build-debug.log` in the system temporary folder instead.

| Message or symptom | What to do |
|---|---|
| "Click inside the price list text frame…" | Click into the text so the cursor blinks. Don't select the frame with the selection tool. |
| "Open the price list document first." | Open the template before running the script. |
| The file picker opens, or opens in OneDrive | The configured export isn't on this computer. Save it into `data/`, and set it to **Always keep on this device** if the folder syncs. |
| "Locate the data file and try again." | No export was chosen or found. Check the country and that the file is in `data/`. |
| "missing required columns" | The export is wrong or incomplete. Check the country matches the export and the header names above. |
| "line(s) that are not product rows were skipped" | The export contains an error message. The build still completes, but check with whoever runs the export that no product is missing. |
| "No products matched…" | Check the brand and type (dialog or frame name), `collection.patterns`, and that the rows have a price and contents. |
| "Find Sunbrella InDesign File…" or "no text frame named 'logo'" | Put `Sunbrella.indd` in `templates/assets/` with a frame named `logo`, or set `assets.sunbrellaLogo`. |
| "Could not read config.json" | The JSON has a syntax error, such as a missing comma, a trailing comma or a comment. |
| Text still overset after the build | A single product may be taller than a column. Check the last frame. |
| Validator reports hidden (overset) prices | Usually a text frame is overset too. Re-run the build in a fresh template, or add frames so the list fits. |
| `NA` after `update-prices.jsx` | That pattern isn't in the selected export. Check the export is the right country and is current. |
| "No price cells were found" (`update-prices.jsx`) | The document wasn't made by `build.jsx`. Build the list first, then update it. |
| Country of origin is missing | Choose **Include Country of Origin: Yes**, or build from the named frame, which always includes it. |

`Complete.jsx` is optional. If it exists in `ct-price-list/`, the build runs it at the end instead of showing the summary.
