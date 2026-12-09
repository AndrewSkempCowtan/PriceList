// Validate a built/updated price-list document against its source export.
// Run from InDesign after build.jsx or update-prices.jsx. This script only reads
// the document; it does not change document content or styles.

var validationReport = [];
var validationErrors = 0;
var validationWarnings = 0;

function validationLog(message) {
    validationReport.push(message);
}

function validationError(message) {
    validationErrors++;
    validationLog("FAIL: " + message);
}

function validationWarning(message) {
    validationWarnings++;
    validationLog("WARNING: " + message);
}

function validationTrim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
}

function validationFindColumn(headers, name) {
    for (var i = 0; i < headers.length; i++) {
        if (validationTrim(headers[i]) == name) return i;
    }
    return -1;
}

function validationNormalizePrice(value) {
    return validationTrim(value).replace(/[\s\u00A0]/g, "");
}

function validationReadExport(file) {
    if (!file || !file.exists) {
        validationError("The selected source export does not exist.");
        return null;
    }
    if (!file.open("r")) {
        validationError("Could not open source export: " + file.fsName);
        return null;
    }

    var content = file.read();
    file.close();
    content = content.replace(/^\uFEFF/, "");
    var lines = content.split(/\r\n|\n\r|\r|\n/);
    if (lines.length < 2) {
        validationError("The source export is empty or has no product rows.");
        return null;
    }

    var headers = lines[0].split("|");
    var skuColumn = validationFindColumn(headers, "Pattern");
    var priceColumn = validationFindColumn(headers, "SELLPRICE");
    if (priceColumn < 0) priceColumn = validationFindColumn(headers, "CADSELL");
    if (skuColumn < 0) validationError("Source export is missing the required Pattern column.");
    if (priceColumn < 0) validationError("Source export needs a SELLPRICE or CADSELL column.");
    if (skuColumn < 0 || priceColumn < 0) return null;

    var prices = {};
    var rowCount = 0;
    var duplicateRows = 0;
    for (var lineIndex = 1; lineIndex < lines.length; lineIndex++) {
        if (validationTrim(lines[lineIndex]) == "") continue;
        var fields = lines[lineIndex].split("|");
        if (fields.length <= skuColumn || fields.length <= priceColumn) continue;
        var sku = validationTrim(fields[skuColumn]);
        if (sku == "") continue;
        if (prices[sku] !== undefined) {
            duplicateRows++; // first row wins, as in update-prices.jsx
        } else {
            prices[sku] = validationTrim(fields[priceColumn]);
        }
        rowCount++;
    }
    if (rowCount == 0) validationError("No product rows with SKUs were found in the source export.");
    if (duplicateRows > 0) validationWarning("Source export has " + duplicateRows + " duplicate SKU row(s); the first row is used for comparison.");

    validationLog("Source: " + file.fsName);
    validationLog("Source rows with SKUs: " + rowCount);
    validationLog("Price field: " + headers[priceColumn]);
    return { prices: prices, skuColumn: skuColumn, priceColumn: priceColumn };
}

function validationChooseExport() {
    var scriptFolder = File($.fileName).parent;
    var repoRoot = scriptFolder.parent;
    var dataFolder = Folder(repoRoot.fullName + "/Contents/data");
    var previousFolder = Folder.current;
    var sourceFile = null;
    try {
        if (dataFolder.exists) Folder.current = dataFolder;
        sourceFile = File.openDialog("Select the exact data export used for the build or price update");
    } finally {
        Folder.current = previousFolder;
    }
    return sourceFile;
}

function validationCheckDocument(doc, source) {
    var tables;
    try {
        tables = doc.stories.everyItem().tables.everyItem().getElements();
    } catch (tableError) {
        tables = [];
    }

    validationLog("Document: " + doc.name);
    validationLog("Tables found: " + tables.length);
    if (tables.length == 0) {
        validationError("No tables found. The build may not have populated the document.");
        return;
    }

    var cell1BySku = {};
    var cell2BySku = {};
    var priceCellCount = 0;
    var naCount = 0;
    var emptyPriceCount = 0;
    var mismatches = 0;
    var missingSkus = 0;
    var placeholderCount = 0;
    var oversetPriceCount = 0;

    for (var tableIndex = 0; tableIndex < tables.length; tableIndex++) {
        var cells = tables[tableIndex].cells;
        for (var cellIndex = 0; cellIndex < cells.length; cellIndex++) {
            var cell = cells[cellIndex];
            var label = String(cell.label || "");
            var sku = "";
            if (/cell1$/.test(label)) {
                sku = label.replace(/cell1$/, "");
                cell1BySku[sku] = (cell1BySku[sku] || 0) + 1;
            } else if (/cell2$/.test(label)) {
                sku = label.replace(/cell2$/, "");
                cell2BySku[sku] = (cell2BySku[sku] || 0) + 1;
                priceCellCount++;
                // cell.contents can read as blank for a cell whose text is overset or not yet
                // laid out (e.g. in overset story text), so read the text itself.
                var actualPrice = validationTrim(cell.texts.length > 0 ? cell.texts[0].contents : cell.contents);
                if (cell.overflows) {
                    oversetPriceCount++;
                    if (oversetPriceCount <= 10) validationLog("Price cell for " + sku + " is overset (text does not fit or is in overset story text).");
                }
                if (actualPrice == "NA") {
                    naCount++;
                    continue;
                }
                if (actualPrice == "") {
                    emptyPriceCount++;
                    continue;
                }
                if (source && source.prices[sku] === undefined) {
                    missingSkus++;
                    continue;
                }
                if (source && validationNormalizePrice(actualPrice) != validationNormalizePrice(source.prices[sku])) {
                    mismatches++;
                    if (mismatches <= 10) {
                        validationLog("Price mismatch for " + sku + ": document='" + actualPrice + "', export='" + source.prices[sku] + "'.");
                    }
                }
            }
        }
    }

    if (priceCellCount == 0) {
        validationError("No generated price cells (labels ending in cell2) found. The build may not have completed or may be using an older script.");
    }
    if (emptyPriceCount > 0) validationError(emptyPriceCount + " generated price cell(s) are empty.");
    if (oversetPriceCount > 0) validationError(oversetPriceCount + " price cell(s) are not visible (overset). If a text frame is also overset, add pages/frames so the list fits.");
    if (naCount > 0) validationError(naCount + " price cell(s) contain NA; the SKU was not found in the selected export.");
    if (missingSkus > 0) validationError(missingSkus + " document SKU(s) are absent from the selected export.");
    if (mismatches > 0) validationError(mismatches + " document price(s) do not match the selected export.");

    var unpaired = 0;
    for (var priceSku in cell2BySku) {
        if (cell2BySku.hasOwnProperty(priceSku) && !cell1BySku[priceSku]) unpaired++;
    }
    if (unpaired > 0) validationError(unpaired + " price SKU(s) have no matching product cell label (cell1).");

    var allStoriesText = "";
    try {
        var stories = doc.stories.everyItem().getElements();
        for (var storyIndex = 0; storyIndex < stories.length; storyIndex++) {
            allStoriesText += stories[storyIndex].contents + "\n";
        }
    } catch (storyError) {
        validationWarning("Could not scan all document stories for leftover build markers.");
    }
    var markerMatches = allStoriesText.match(/<Pattern>|<SKUs>|<Contents>|<Spec2s?>|<Designer>|<SunLogo>|#<SKU>/g);
    if (markerMatches) {
        placeholderCount = markerMatches.length;
        validationError(placeholderCount + " unprocessed build marker(s) remain in the document.");
    }

    var overflowCount = 0;
    try {
        var textFrames = doc.textFrames.everyItem().getElements();
        for (var frameIndex = 0; frameIndex < textFrames.length; frameIndex++) {
            if (textFrames[frameIndex].overflows) overflowCount++;
        }
    } catch (overflowError) {
        validationWarning("Could not inspect text-frame overset status.");
    }
    if (overflowCount > 0) validationError(overflowCount + " text frame(s) have overset text.");

    validationLog("Generated price cells checked: " + priceCellCount);
    validationLog("NA prices: " + naCount);
    validationLog("Empty prices: " + emptyPriceCount);
    validationLog("Overset (hidden) prices: " + oversetPriceCount);
    validationLog("Price mismatches: " + mismatches);
    validationLog("Document SKUs missing from export: " + missingSkus);
    validationLog("Frames with overset text: " + overflowCount);
}

function validationWriteReport(root, status) {
    var outputFolder = Folder(root.fullName + "/Output");
    if (!outputFolder.exists) outputFolder.create();
    var reportFile = File(outputFolder.fullName + "/validation-report.txt");
    if (reportFile.open("w")) {
        reportFile.encoding = "UTF-8";
        reportFile.writeln("Price List Validation: " + status);
        reportFile.writeln("Run: " + new Date().toString());
        reportFile.writeln("");
        for (var i = 0; i < validationReport.length; i++) reportFile.writeln(validationReport[i]);
        reportFile.writeln("");
        reportFile.writeln("Errors: " + validationErrors + " | Warnings: " + validationWarnings);
        reportFile.close();
        return reportFile.fsName;
    }
    return "Could not write validation report to " + reportFile.fsName;
}

function runPriceListValidation() {
    if (app.documents.length == 0) {
        alert("Open the built or updated price-list document, then run this validator again.");
        return;
    }

    var doc = app.activeDocument;
    var sourceFile = validationChooseExport();
    if (sourceFile == null) {
        alert("Validation cancelled; no source export was selected.");
        return;
    }

    var source = validationReadExport(sourceFile);
    if (source != null) validationCheckDocument(doc, source);

    var status = (validationErrors == 0 ? "PASS" : "FAIL");
    var repoRoot = File($.fileName).parent.parent;
    var reportPath = validationWriteReport(repoRoot, status);
    var summary = "Price List Validation: " + status + "\rErrors: " + validationErrors + "\rWarnings: " + validationWarnings + "\r\r" + reportPath;
    if (validationErrors > 0) {
        summary += "\r\rSee the validation report for details. The document was not changed.";
    } else {
        summary += "\r\rDocument structure and prices match the selected export.";
    }
    alert(summary);
}

runPriceListValidation();
