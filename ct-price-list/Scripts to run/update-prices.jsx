// Update the prices in an existing price list (built by build.jsx) from a new export.
// Each price cell is labeled "<SKU>cell2"; its text is replaced with the export's price for that SKU.
// SKUs not in the export are set to NA. The whole update is one undo step (Edit › Undo).
// You always pick the export file; US (SELLPRICE) or Canadian (CADSELL) prices are detected from it.

upMain();

function upMain() {
    if (app.documents.length == 0) {
        alert("Open the price list document first, then run this script again.");
        return;
    }
    var doc = app.activeDocument;
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    var priceCells = upFindPriceCells(doc);
    if (priceCells.length == 0) {
        alert("No price cells were found in this document.\r\rThis script updates lists made by build.jsx (price cells labeled <SKU>cell2). Build the list first.");
        return;
    }

    // Pick the export (saved on this computer); the picker opens in ct-price-list/Contents/data/.
    var root = File($.fileName).parent.parent; // ct-price-list (this script is in "Scripts to run/")
    var file = upChooseFile(root);
    if (file == null) {
        alert("Price update cancelled; no file was selected. The document was not changed.");
        return;
    }

    var data = upReadExport(file);
    if (data == null) return;

    var priceKind = (data.priceName == "CADSELL" ? "Canadian prices (CADSELL)" : "US prices (SELLPRICE)");
    if (!confirm("Update " + priceCells.length + " price cells with " + priceKind + " from:\r\r" + file.fsName + "\r\r" +
        data.rows + " product rows in this export.")) {
        alert("Price update cancelled. The document was not changed.");
        return;
    }

    var result;
    app.doScript(function () { result = upApplyPrices(doc, priceCells, data.prices); },
        ScriptLanguage.JAVASCRIPT, undefined, UndoModes.ENTIRE_SCRIPT, "Update prices");

    var reportPath = upWriteReport(root, file, data, result);

    var summary = "Price update complete.\r\r" +
        "Price cells checked: " + priceCells.length + "\r" +
        "Changed: " + result.changed + "\r" +
        "Unchanged: " + result.unchanged + "\r" +
        "Not in export (set to NA): " + result.na.length;
    if (result.na.length > 0) summary += "\r  " + upFirst(result.na, 15);
    if (result.zero.length > 0) summary += "\r\rExport price is $0 or blank for: " + upFirst(result.zero, 15);
    if (data.malformed.length > 0) {
        summary += "\r\rThe export has " + data.malformed.length + " line(s) that are not product rows (line " +
            upFirst(data.malformed, 10) + "). Check that no products are missing from the export.";
    }
    summary += "\r\rReport: " + reportPath + "\rUse Edit › Undo to reverse the whole update.";

    var completeScript = File(root.fullName + '/Complete.jsx');
    if (completeScript.exists) {
        $.evalFile(completeScript);
    } else {
        alert(summary);
    }
}

// Every table cell labeled "<SKU>cell2" in every story.
function upFindPriceCells(doc) {
    var found = [];
    for (var s = 0; s < doc.stories.length; s++) {
        var tables = doc.stories[s].tables;
        for (var t = 0; t < tables.length; t++) {
            var cells = tables[t].cells.everyItem().getElements();
            for (var c = 0; c < cells.length; c++) {
                if (/cell2$/.test(String(cells[c].label))) found.push(cells[c]);
            }
        }
    }
    return found;
}

// File picker that opens in ct-price-list/Contents/data/. File.openDialog ignores the starting folder on
// some systems, so open the dialog from a file inside data/ instead.
function upChooseFile(root) {
    var prompt = "Select the price export to update from (saved on this computer)";
    var filter = ($.os.indexOf("Windows") >= 0) ? "Price exports (*.txt):*.txt;All files:*.*" : null;
    var dataFolder = Folder(root.fullName + "/Contents/data");
    if (!dataFolder.exists) return File.openDialog(prompt, filter);

    var start = File(dataFolder.fullName + "/USpricelist.txt");
    if (!start.exists) {
        var txtFiles = dataFolder.getFiles("*.txt");
        start = txtFiles.length > 0 ? txtFiles[0] : File(dataFolder.fullName + "/pricelist.txt");
    }
    return start.openDlg(prompt, filter);
}

function upTrim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
}

// SKU -> price from the export. The first row for a SKU wins.
// Lines that are not product rows (too few fields) are skipped and reported.
function upReadExport(file) {
    if (!file.exists) {
        alert("The export file was not found on this computer:\r" + file.fsName + "\r\rSave the export into ct-price-list/Contents/data/ and try again.");
        return null;
    }
    if (!file.open("r")) {
        alert("Could not open the export:\r" + file.fsName + "\r\rIf it is in OneDrive, make sure it is set to Always keep on this device.");
        return null;
    }
    var lines = file.read().replace(/^﻿/, "").split(/\r\n|\n\r|\r|\n/);
    file.close();

    var header = lines[0].split("|");
    var skuPos = -1, pricePos = -1, priceName = "";
    for (var h = 0; h < header.length; h++) {
        var name = upTrim(header[h]);
        if (name == "Pattern" && skuPos < 0) skuPos = h;
        if (name == "SELLPRICE" && pricePos < 0) { pricePos = h; priceName = name; }
    }
    if (pricePos < 0) {
        for (var h2 = 0; h2 < header.length; h2++) {
            if (upTrim(header[h2]) == "CADSELL") { pricePos = h2; priceName = "CADSELL"; break; }
        }
    }
    if (skuPos < 0 || pricePos < 0) {
        alert("The export is missing the " + (skuPos < 0 ? "Pattern" : "SELLPRICE/CADSELL") + " column:\r" + file.fsName +
            "\r\rThe document was not changed.");
        return null;
    }

    var prices = {};
    var rows = 0;
    var malformed = [];
    for (var i = 1; i < lines.length; i++) {
        if (upTrim(lines[i]) == "") continue;
        var fields = lines[i].split("|");
        if (fields.length <= skuPos || fields.length <= pricePos) {
            malformed.push(i + 1);
            continue;
        }
        var sku = upTrim(fields[skuPos]);
        if (sku == "") continue;
        if (!prices.hasOwnProperty(sku)) prices[sku] = upTrim(fields[pricePos]);
        rows++;
    }
    if (rows == 0) {
        alert("No product rows were found in the export:\r" + file.fsName + "\r\rThe document was not changed.");
        return null;
    }
    return { prices: prices, rows: rows, malformed: malformed, priceName: priceName };
}

function upApplyPrices(doc, priceCells, prices) {
    var result = { changed: 0, unchanged: 0, na: [], zero: [], changes: [] };
    var priceStyle = null;
    try {
        var style = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Price');
        if (style.isValid) priceStyle = style;
    } catch (styleError) {}

    for (var i = 0; i < priceCells.length; i++) {
        var cell = priceCells[i];
        var sku = upTrim(String(cell.label).replace(/cell2$/, ""));
        var current = upTrim(cell.texts[0].contents);
        var price = prices.hasOwnProperty(sku) ? prices[sku] : null;

        var newText;
        if (price == null) {
            newText = "NA";
            if (!upContains(result.na, sku)) result.na.push(sku);
        } else {
            newText = price;
            if ((price == "" || price == "$" || price == "$0") && !upContains(result.zero, sku)) result.zero.push(sku);
        }

        if (current == newText) {
            result.unchanged++;
            continue;
        }
        cell.contents = newText;
        if (priceStyle) cell.texts[0].appliedParagraphStyle = priceStyle;
        result.changed++;
        result.changes.push(sku + ": " + (current == "" ? "(blank)" : current) + " -> " + newText);
    }
    return result;
}

function upWriteReport(root, file, data, result) {
    var outputFolder = Folder(root.fullName + "/Output");
    if (!outputFolder.exists) outputFolder.create();
    var report = File(outputFolder.fullName + "/update-prices-report.txt");
    report.encoding = "UTF-8";
    if (!report.open("w")) return "(could not write " + report.fsName + ")";
    report.writeln("Price update: " + new Date().toString());
    report.writeln("Export: " + file.fsName + " (" + data.rows + " rows, prices from " + data.priceName + ")");
    report.writeln("Changed: " + result.changed + " | Unchanged: " + result.unchanged + " | NA: " + result.na.length);
    if (data.malformed.length > 0) report.writeln("Export lines that are not product rows: " + data.malformed.join(", "));
    report.writeln("");
    report.writeln("Not in export (set to NA):");
    for (var n = 0; n < result.na.length; n++) report.writeln("  " + result.na[n]);
    report.writeln("");
    report.writeln("Export price $0 or blank:");
    for (var z = 0; z < result.zero.length; z++) report.writeln("  " + result.zero[z]);
    report.writeln("");
    report.writeln("Changes:");
    for (var c = 0; c < result.changes.length; c++) report.writeln("  " + result.changes[c]);
    report.close();
    return report.fsName;
}

function upContains(list, value) {
    for (var i = 0; i < list.length; i++) if (list[i] == value) return true;
    return false;
}

function upFirst(list, count) {
    return list.slice(0, count).join(", ") + (list.length > count ? " and " + (list.length - count) + " more" : "");
}
