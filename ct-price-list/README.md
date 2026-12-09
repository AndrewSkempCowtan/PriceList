# ct-price-list

Collection Price List automation for Adobe InDesign. The scripts build a collection-specific price list from pipe-delimited Cowtan & Tout/Jan Churchill product exports.

## What's here

| Path | What |
|---|---|
| `scripts/build.jsx` | Builds the price-list layout in the open InDesign document. It supports country selection, configured regional exports, collection filtering, and US/Canadian price columns. |
| `scripts/update-prices.jsx` | Updates the prices in an existing list from a selected export. Patterns missing from the export are changed to `NA`. |
| `common/config.jsx` | Shared configuration and file-resolution helpers, including the country/file dialog and collection-pattern matching. |
| `config.json` | Repository configuration for brand, type, collection, region, data files, and assets. |
| `config.local.example.json` | Example machine-specific path overrides. Copy it to `config.local.json` when needed. |
| `templates/Jane Churchill Fabric Price List Template.idml` | Script-ready InDesign template for the Jane Churchill Fall 2026 collection. |
| `fixtures/` | Test fixture data. |
| `reference/` | Reference PDF for visual comparison. |
| `data/` | Local product exports. US and Canadian exports should be stored here. |
| `legacy/` | Original scripts retained for reference. |
| `output/` | Generated PDFs and `build-debug.log` when diagnostic logging is enabled. |

## Country and data-file selection

When `scripts/build.jsx` starts, it presents a **Price List Country** dialog with:

- United States (`US`)
- Canada (`CA`)

The script then resolves the data file as follows:

1. It uses the regional path from `config.json` or `config.local.json` if that file exists locally.
2. For US builds, the default configured file is `data/USpricelist.txt`.
3. For Canadian builds, the default configured file is `data/CADpricelist.txt`.
4. If the configured file is not available locally, the script opens a file-selection dialog starting in `ct-price-list/data/`.

The selection is held in memory for the build and does not overwrite `config.json`.

The data paths in `config.json` are:

```json
"region": "US",
"data": {
  "US": "data/USpricelist.txt",
  "CA": "data/CADpricelist.txt"
}
```

To override a path on one machine, copy `config.local.example.json` to `config.local.json` and change the relevant entry. `config.local.json` is intended for machine-specific paths and should not be committed.

## Collection filtering

`collection.patterns` accepts comma-separated exact patterns and ranges:

```json
"patterns": "J0319-J0359, J0069, J896F"
```

An empty pattern value matches all patterns for the selected brand and type.

## Building a price list

1. Pull the latest repository changes.
2. Make sure the required US or Canadian export is locally available in `ct-price-list/data/`.
3. Open the InDesign template or an existing script-ready document.
4. Place the cursor inside the first price-list text frame.
5. Run `scripts/build.jsx` through InDesign's Scripts panel.
6. Choose the country and confirm the file selection if prompted.
7. Use `output/build-debug.log` to diagnose build problems.
8. Export the finished InDesign document to PDF and compare it with `reference/`.

The script reads `DESC111` for sorting and expects the export header to contain fields such as `BNAME`, `Type`, `Pattern`, `SELLPRICE` or `CADSELL`, `DESC3`, `C1`, `FAB1`, `WIDTH`, and `COUNTRY`. US exports use `SELLPRICE`; Canadian exports use `CADSELL`.

## Adobe InDesign errors and fixes

### Country or file dialog does not appear

- Confirm that `build.jsx` and `common/config.jsx` are from the latest `main` branch.
- Confirm that InDesign is showing the `ct-price-list/scripts/` alias, not an old scripts-folder copy.
- Reload or restart InDesign after changing script files.
- Make sure `app.selection[0]` is inside a text frame, not on the page canvas or in a panel.

### "No document open" or "No selection"

The script requires an open InDesign document and a blinking cursor or selection inside a text frame. Open the `.indt` template or script-ready document and click inside the first threaded frame before running the script.

### The file picker opens in OneDrive or Cloud storage

OneDrive or another cloud provider may be the operating system's active file location. This does not mean the script failed:

- Open a copy of the export from `ct-price-list/data/` if it is available locally.
- In OneDrive, use **Always keep on this device** for `USpricelist.txt` or `CADpricelist.txt`.
- Copy the export into `ct-price-list/data/` on the local disk.
- Confirm that the file is not cloud-only or unavailable offline.

The script will not open the cloud picker when the configured local file exists and is readable.

### "Locate the data file and try again"

The script could not find or use a data file. Verify:

- The selected country matches the export type.
- `config.json` names the correct local file.
- `USpricelist.txt` or `CADpricelist.txt` exists locally.
- The file is not open exclusively in another application.
- The export has not been moved or renamed.

### "Could not read" a JSON configuration file

This indicates a syntax problem in `config.json` or `config.local.json`. Use valid JSON, check commas and quotation marks, and remove any comments or trailing commas.

### "Find Sunbrella InDesign File and try again"

`build.jsx` requires a Sunbrella InDesign asset before it completes the build. Place `Sunbrella.indd` at:

```text
templates/assets/Sunbrella.indd
```

You can alternatively set `assets.sunbrellaLogo` in `config.json` or `config.local.json` to an absolute or repository-relative path.

### Missing logo asset or incorrect asset path

Check `templates/assets/Sunbrella.indd` and `config.json`. The script first checks the configured path, then legacy locations, and finally asks the user to select the file.

### Price column is wrong or missing

- US exports must contain `SELLPRICE`.
- Canadian exports must contain `CADSELL`.
- The export must be pipe-delimited (`|`).
- The header names must match the names listed in the build section.

### Products or patterns are missing

Check the following:

- The brand and type are correct in the dialog or in the named text frame.
- `collection.patterns` includes the required SKU or range.
- The export row has a non-zero price.
- Required fields such as pattern, SKU, content, and width are present.
- The SKU is not starting with `P` and the script's existing skip rules do not exclude it.

### Country of origin is missing

Choose **Include Country of Origin: Yes** in the build dialog, or use a text frame labeled for a brand/type where origin is enabled. The script expects the export's `COUNTRY` field.

### Text frame has overset text

An overset occurs when the layout fills the frame, causing a red `+` indicator:

- Confirm the correct template is being used.
- Check the collection pattern range.
- Remove two-column-heavy or unexpectedly included rows.
- Resize or rethread the template frames only if the approved layout allows it.
- Review the last row and the PDF against `reference/`.

### `NA` appears after running `update-prices.jsx`

`NA` means the existing pattern/SKU was not found in the selected export. Confirm that the export is from the correct country and contains the current `Pattern` column.

### Complete.jsx runs unexpectedly or not at all

`Complete.jsx` is optional. If present at the repository root, `build.jsx` evaluates it after the build. If absent, the script shows `Done!` instead.

### Build logging is disabled or moved

The normal log location is:

```text
ct-price-list/output/build-debug.log
```

If that location is unwritable, InDesign writes a fallback log to the system temporary folder:

```text
ct-price-list-build-debug.log
```

When neither location is writable, diagnostic logging is disabled and an alert explains the error.

## Annual/price-only updates

1. Put the new export in `data/`.
2. Open the existing InDesign price list.
3. Run `update-prices.jsx`.
4. Select the new export.
5. Search for `NA` and identify patterns missing from the export.
6. Export the revised list to PDF.

## Canada

The Canadian export is expected at `data/CADpricelist.txt` unless overridden in `config.json` or `config.local.json`. Canadian prices are read from `CADSELL`; US prices are read from `SELLPRICE`.

## Still needed

- First real InDesign test after OneDrive or local-file behavior changes.
- Confirm the Canadian layout against a Canadian reference PDF.
- Replace or supply `templates/assets/Sunbrella.indd` on every build machine.
- Add `Complete.jsx` only if repository-specific post-processing is required.
