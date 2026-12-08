# ct-price-list

Collection Price List (e.g. Jane Churchill Fall 2026). Built in InDesign from Jane's `pricelist` export.

## What's here

| Path | What |
|---|---|
| `scripts/build.jsx` | Builds the list. Edmond's `CTPriceGuide_v3.jsx` with three additions: paths from `config.json`, the **collection filter** (`collection.patterns`), and Canadian data support (`CADSELL`). Layout code untouched. |
| `scripts/update-prices.jsx` | Edmond's `CTPriceGuide_UpdatePrices.jsx`, unchanged: swaps every price in an already-built list from a new data file; missing patterns show `NA`. |
| `config.json` | Brand, type, collection patterns, region, data and asset paths. |
| `templates/Jane Churchill Fabric Price List Template.idml` | Script-ready template rebuilt from the Fall 2026 PDF: master page with logo and title, 3 columns, 6 threaded pages, first frame named `!#!Jane Churchill-Fabric`, Edmond's styles included. Preview PNG alongside. |
| `fixtures/` | The 43 Fall 2026 rows from `pricelist_US.txt` (43 patterns), for testing. |
| `reference/` | Edmond's Fall 2026 PDF to compare against. |
| `data/` | Real exports (gitignored). `pricelist_US.txt` is there to start. |
| `legacy/` | Edmond's original scripts, unchanged. |

## Collection filter

`collection.patterns` takes patterns and ranges: `"J0319-J0359, J0069, J896F"`. Tested against the real data: returns exactly the 43 patterns on the Fall 2026 PDF (without it, the script returns all 285 Jane Churchill fabrics). Leave it empty for the whole brand.

## Still needed

- `templates/assets/Sunbrella.indd`: **required**. Edmond's script opens it on every run and stops if it can't find it, even for collections with no Sunbrella patterns
- `Complete.jsx` (optional, runs after the script; place at repo root)
- A Canadian data file and a Canadian reference PDF, to confirm the CA layout
- First real test in InDesign (see RUNBOOK)
