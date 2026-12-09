//@include "../Contents/common/config.jsx"
// Folder layout (see README):
//   ct-price-list/Scripts to run/  this script
//   ct-price-list/Contents/        config.json, config.local.json, common/, data/, templates/ ...
//   ct-price-list/Output/          build-debug.log and reports
// Paths in config.json are relative to Contents/.
var CT_ROOT = File($.fileName).parent.parent; // ct-price-list
var CT_CONTENT = Folder(CT_ROOT.fullName + "/Contents");
var CT_OUTPUT = Folder(CT_ROOT.fullName + "/Output");
if (!CT_OUTPUT.exists) CT_OUTPUT.create();
var CT = ctLoadConfig(CT_CONTENT);
var CT_PATTERNS = ctParsePatternSpec(CT.collection ? CT.collection.patterns : "");
var CT_DEBUG = true; // Set false to disable diagnostic logging.
var CT_DEBUG_LOG_ENABLED = true;
var CT_DEBUG_LOG_FAILURE_ALERTED = false;
var CT_DEBUG_LOG_PATH = CT_OUTPUT.fullName + "/build-debug.log";

// Stop here if the country or data-file dialog was cancelled (ctLoadConfig already said so).
if (!CT.cancelled) {
    ctDebugStart();
    try {
        ctDebugCheckpoint("Script entry");
        main();
        ctDebugCheckpoint("Script exit");
    } catch (ctBuildError) {
        ctDebugCheckpoint("Unhandled error: " + ctBuildError);
        throw ctBuildError;
    }
}

function ctDebugStart() {
    if (!CT_DEBUG) {
        return;
    }
    ctDebugWrite("=== Build started ===", "w");
}

function ctDebugCheckpoint(message) {
    if (CT_DEBUG) {
        ctDebugWrite(message, "a");
    }
}

function ctDebugWrite(message, mode) {
    if (!CT_DEBUG_LOG_ENABLED) {
        return;
    }
    var ctDebugError = ctTryDebugWrite(CT_DEBUG_LOG_PATH, mode, message);
    if (ctDebugError != "") {
        var ctFallbackPath = "";
        var ctFallbackError = "";
        try {
            ctFallbackPath = Folder.temp.fullName + "/ct-price-list-build-debug.log";
            if (ctFallbackPath != CT_DEBUG_LOG_PATH) {
                ctFallbackError = ctTryDebugWrite(ctFallbackPath, mode, message);
            } else {
                ctFallbackError = "Fallback path is the same as the project log path.";
            }
        } catch (ctFolderError) {
            ctFallbackError = ctFolderError.toString();
        }
        if (ctFallbackError == "") {
            CT_DEBUG_LOG_PATH = ctFallbackPath;
            if (!CT_DEBUG_LOG_FAILURE_ALERTED) {
                CT_DEBUG_LOG_FAILURE_ALERTED = true;
                alert("Could not write the project log. Diagnostic logging is using this fallback instead:\r" + CT_DEBUG_LOG_PATH + "\rProject log error: " + ctDebugError);
            }
            return;
        }
        CT_DEBUG_LOG_ENABLED = false;
        if (!CT_DEBUG_LOG_FAILURE_ALERTED) {
            CT_DEBUG_LOG_FAILURE_ALERTED = true;
            alert("Debug logging is disabled because neither log location is writable.\rProject log: " + ctDebugError + "\rTemporary log: " + ctFallbackError);
        }
    }
}

function ctTryDebugWrite(path, mode, message) {
    var debugFile = File(path);
    var isOpen = false;
    try {
        if (!debugFile.open(mode)) {
            return "Could not open " + debugFile.fsName;
        }
        isOpen = true;
        debugFile.writeln(new Date().toString() + " | " + message);
        debugFile.close();
        return "";
    } catch (ctWriteError) {
        if (isOpen) {
            try { debugFile.close(); } catch (ctCloseError) {}
        }
        return ctWriteError.toString();
    }
}

function ctTrim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
}

function ctDataValue(line, position) {
    if (position == null || position < 0 || position >= line.length) return "";
    return ctTrim(line[position]);
}


// A field counts as empty when it is missing or only spaces (the export pads blanks with ' ').
function ctHasValue(value) {
    return ctTrim(value) != "";
}

// Value with trailing padding removed, as the original script did.
function ctRaw(line, position) {
    if (position == null || position < 0 || position >= line.length) return "";
    return String(line[position]).replace(/ +$/, "");
}

function main() {
    ctDebugCheckpoint("main: checking document and selection");
    var test = false;
    if (app.documents.length == 0) {
        ctDebugCheckpoint("main: no document open; build not started");
        alert("Open the price list document first.");
        return;
    }
    var sel = app.selection[0];
    if (sel == null || sel.constructor.name != "InsertionPoint" || sel.parentTextFrames.length == 0) {
        ctDebugCheckpoint("main: selection is not a text cursor; build not started");
        alert("Click inside the price list text frame so the cursor is blinking (do not select the frame itself), then run the script again.");
        return;
    }

    var frameName = sel.parentTextFrames[0].name;
    ctDebugCheckpoint("main: cursor is in frame '" + frameName + "'");
    if (frameName.search('!#!') < 0) {
        ctDebugCheckpoint("main: opening options dialog");
        var dialogData = dialog();
        if (dialogData.length > 0) {
            ctDebugCheckpoint("main: options accepted");
            priceGuide(dialogData[0], dialogData[1], dialogData[2], test);
        } else {
            ctDebugCheckpoint("main: options dialog cancelled");
        }
    } else {
        var selectedBrand = frameName.replace('!#!', '').replace(/\-.+$/, '');
        var selectedType = frameName.replace('!#!', '').replace(/^.+\-/, '');
        ctDebugCheckpoint("main: using labeled frame for " + selectedBrand + " / " + selectedType);
        priceGuide(0, selectedBrand, selectedType, test); // country of origin enabled
    }
}

function priceGuide(PGSwitch, selectedBrand, selectedType, test) {
    var doc = app.activeDocument;
    ctDebugCheckpoint("priceGuide: start for " + selectedBrand + " / " + selectedType);
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    var ph1 = doc.viewPreferences.horizontalMeasurementUnits;
    var pv1 = doc.viewPreferences.verticalMeasurementUnits;
    doc.viewPreferences.horizontalMeasurementUnits = MeasurementUnits.points;
    doc.viewPreferences.verticalMeasurementUnits = MeasurementUnits.points;

    try {
        priceGuideBuild(doc, PGSwitch, selectedBrand, selectedType, test);
    } finally {
        doc.viewPreferences.horizontalMeasurementUnits = ph1;
        doc.viewPreferences.verticalMeasurementUnits = pv1;
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        ctDebugCheckpoint("priceGuide: finished and restored measurement units");
    }
}

function priceGuideBuild(doc, PGSwitch, selectedBrand, selectedType, test) {
    var file = ctFindFile(CT_CONTENT, ctDataPath(CT), ["~/Cowtan Sync/pricelist.txt", "///Public/All Brands/Price Guides/data/pricelist.txt"], "Select Data File");
    ctDebugCheckpoint("priceGuide: data file resolved: " + (file == null ? "not found" : file.fsName));
    if (file == null) {
        ctDebugCheckpoint("priceGuide: no data file selected");
        alert("Locate the data file and try again.");
        return;
    }

    var sunbrellaLogoFile = ctFindFile(CT_CONTENT, CT.assets && CT.assets.sunbrellaLogo, ["~/Desktop/InDesign_Assets/Sunbrella.indd", "///Public/All Brands/Price Guides/logos/Sunbrella.indd"], "Select Sunbrella InDesign File");
    ctDebugCheckpoint("priceGuide: Sunbrella asset resolved: " + (sunbrellaLogoFile == null ? "not found" : sunbrellaLogoFile.fsName));
    if (sunbrellaLogoFile == null) {
        alert('Find Sunbrella InDesign File and try again.');
        ctDebugCheckpoint("priceGuide: stopped because Sunbrella asset was not found");
        return;
    }

    // ---- read and sort the data ------------------------------------------------------------
    ctDebugCheckpoint("priceGuide: reading data file");
    if (!file.open("r")) {
        alert("Could not open the selected data file:\r" + file.fsName);
        ctDebugCheckpoint("priceGuide: data file open failed");
        return;
    }
    var preSortData = file.read().replace(/^﻿/, "").split(/\r\n|\n\r|\r|\n/);
    file.close();
    ctDebugCheckpoint("priceGuide: data read; " + preSortData.length + " lines");

    if (preSortData.length < 2) {
        alert("The selected data file is empty or has no product rows:\r" + file.fsName);
        ctDebugCheckpoint("priceGuide: stopped because data file is empty");
        return;
    }

    var preSortDataHeader = preSortData[0].split('|');
    for (var headerIndex = 0; headerIndex < preSortDataHeader.length; headerIndex++) {
        preSortDataHeader[headerIndex] = ctTrim(preSortDataHeader[headerIndex]);
    }

    var PrePatternPos = findTermPosition('DESC111', preSortDataHeader);
    if (PrePatternPos < 0) PrePatternPos = findTermPosition('DESC11', preSortDataHeader);
    if (PrePatternPos < 0) PrePatternPos = findTermPosition('Pattern', preSortDataHeader);
    if (PrePatternPos < 0) {
        alert("Could not find a pattern column (DESC111, DESC11, or Pattern) in:\r" + file.fsName);
        ctDebugCheckpoint("priceGuide: stopped; no pattern sort column");
        return;
    }
    var PreSKUPos = findTermPosition('Pattern', preSortDataHeader);

    // Rows that are not product records (for example an error message the export system wrote
    // into the file) are left out and listed in the log.
    var minFields = Math.floor(preSortDataHeader.length / 2);
    var malformedLines = [];
    var dataByLine = [];
    for (var p = 1; p < preSortData.length; p++) {
        if (ctTrim(preSortData[p]) == "") continue;
        var preThisLine = preSortData[p].split('|');
        if (preThisLine.length < minFields) {
            malformedLines.push(p + 1);
            ctDebugCheckpoint("priceGuide: skipped malformed line " + (p + 1) + " (" + preThisLine.length + " fields): " + preSortData[p].substr(0, 200));
            continue;
        }
        var sortName = ctDataValue(preThisLine, PrePatternPos);
        if (sortName == "") sortName = ctDataValue(preThisLine, PreSKUPos);
        // Pattern name goes in front of each line, followed by 2 spaces so the pipe does not affect the sort.
        preThisLine.unshift(sortName.replace(/ Wall/ig, '  Wall') + '  ');
        dataByLine.push(preThisLine.join('|'));
    }

    if (dataByLine.length == 0) {
        alert("The selected data file has no readable product rows:\r" + file.fsName);
        ctDebugCheckpoint("priceGuide: stopped; no readable product rows");
        return;
    }

    dataByLine.sort();
    dataByLine.unshift('PatterName|' + preSortData[0]);

    var dataHeader = dataByLine[0].split('|');
    for (var dataHeaderIndex = 0; dataHeaderIndex < dataHeader.length; dataHeaderIndex++) {
        dataHeader[dataHeaderIndex] = ctTrim(dataHeader[dataHeaderIndex]);
    }

    var P = {
        BNAME: findTermPosition('BNAME', dataHeader),
        Type: findTermPosition('Type', dataHeader),
        Pattern: findTermPosition('PatterName', dataHeader),
        TM: findTermPosition('TM', dataHeader),
        SKU: findTermPosition('Pattern', dataHeader),
        Price: findTermPosition('SELLPRICE', dataHeader),
        Designer: findTermPosition('DESC3', dataHeader),
        Colorways: findTermPosition('C1', dataHeader),
        Fab1: findTermPosition('FAB1', dataHeader),
        Width: findTermPosition('WIDTH', dataHeader),
        SQFT: findTermPosition('SQFT', dataHeader),
        THICK: findTermPosition('THICK', dataHeader),
        VHRPT: findTermPosition('VHRPT', dataHeader),
        WEIGHT: findTermPosition('WEIGHT', dataHeader),
        COUNTRY: findTermPosition('COUNTRY', dataHeader),
        FIN1: findTermPosition('FIN1', dataHeader),
        TEST1: findTermPosition('TEST1', dataHeader),
        QLT1: findTermPosition('QLT1', dataHeader),
        DESC4: findTermPosition('DESC4', dataHeader),
        COORDINATE: findTermPosition('COORDINATE', dataHeader)
    };
    if (P.Price == -1) P.Price = findTermPosition('CADSELL', dataHeader);

    var requiredColumns = [['BNAME', P.BNAME], ['Type', P.Type], ['Pattern', P.SKU], ['SELLPRICE/CADSELL', P.Price],
        ['C1', P.Colorways], ['FAB1', P.Fab1], ['WIDTH', P.Width], ['FIN1', P.FIN1], ['TEST1', P.TEST1], ['QLT1', P.QLT1], ['COORDINATE', P.COORDINATE]];
    var missingColumns = [];
    for (var rc = 0; rc < requiredColumns.length; rc++) {
        if (requiredColumns[rc][1] < 0) missingColumns.push(requiredColumns[rc][0]);
    }
    if (missingColumns.length > 0) {
        alert("The selected data file is missing required columns: " + missingColumns.join(', ') + "\r" + file.fsName);
        ctDebugCheckpoint("priceGuide: stopped; missing columns " + missingColumns.join(','));
        return;
    }
    ctDebugCheckpoint("priceGuide: header positions resolved");

    // The collection filter in config.json applies to the configured brand and type only, so
    // choosing another brand in the dialog still builds that brand's whole list.
    var useCollectionFilter = CT_PATTERNS.length > 0 && selectedBrand == CT.brand && selectedType == CT.type;
    ctDebugCheckpoint("priceGuide: collection filter " + (useCollectionFilter ? "on (" + CT.collection.patterns + ")" : "off"));

    // Copy the Sunbrella logo to the clipboard; it is pasted under each Sunbrella product.
    ctDebugCheckpoint("priceGuide: opening Sunbrella asset");
    var logoDoc = app.open(sunbrellaLogoFile);
    var logoFrame = logoDoc.textFrames.itemByName('logo');
    if (!logoFrame.isValid) {
        logoDoc.close(SaveOptions.no);
        alert("The Sunbrella file has no text frame named 'logo':\r" + sunbrellaLogoFile.fsName);
        ctDebugCheckpoint("priceGuide: stopped; no 'logo' frame in Sunbrella asset");
        return;
    }
    logoFrame.parentStory.texts[0].select();
    app.copy();
    logoDoc.close(SaveOptions.no);
    app.activeDocument = doc;
    ctDebugCheckpoint("priceGuide: logo copied");

    ctDebugCheckpoint("priceGuide: creating styles");
    createStyles();
    ctDebugCheckpoint("priceGuide: styles created");

    if (test) { var loopStart = Math.min(1110, dataByLine.length); var loopEnd = Math.min(1115, dataByLine.length); }
    else { var loopStart = 0; var loopEnd = dataByLine.length; }

    ctDebugCheckpoint("priceGuide: starting product loop, rows " + loopStart + " to " + (loopEnd - 1));
    var placedCount = 0;
    for (var i = loopStart; i < loopEnd; i++) {
        var thisLine = dataByLine[i].split('|');
        var nextLine = (i + 1 < loopEnd) ? dataByLine[i + 1].split('|') : thisLine;

        var row = {
            brand: ctRaw(thisLine, P.BNAME),
            type: ctRaw(thisLine, P.Type),
            pattern: ctRaw(thisLine, P.Pattern).replace(/ +/g, ' ').replace(/ +$/, ''),
            tm: '', // TM column is not used at this time
            sku: ctRaw(thisLine, P.SKU),
            price: ctDataValue(thisLine, P.Price),
            designer: ctRaw(thisLine, P.Designer),
            width: ctDataValue(thisLine, P.Width),
            sqFt: ctDataValue(thisLine, P.SQFT),
            thick: ctDataValue(thisLine, P.THICK),
            repeat: ctRaw(thisLine, P.VHRPT),
            weight: ctDataValue(thisLine, P.WEIGHT),
            country: ctRaw(thisLine, P.COUNTRY),
            copyright: ctRaw(thisLine, P.DESC4)
        };
        var nextSKU = ctRaw(nextLine, P.SKU);

        // ---- rows to skip ----
        if (row.price == '$0' || row.price == '' || row.price == '$') continue;
        if (!ctHasValue(thisLine[P.Fab1])) continue;
        if (row.sku.charAt(0) == 'P' || row.sku == '8875' || (row.sku == 'L8875' && row.sku == nextSKU)) continue;
        if (row.brand != selectedBrand) continue;
        if (row.type != selectedType) continue;
        if (useCollectionFilter && !ctPatternAllowed(row.sku, CT_PATTERNS)) continue;

        // Sunbrella flag
        row.sunbrella = (row.designer == 'Sunbrella' || row.designer == 'SUNBRELLA' || thisLine.join().search(/Sunbrella/i) > -1);
        if (row.sunbrella && row.copyright == '') row.copyright = 'Sunbrella® is a registered\n\ttrademark of Glen Raven, Inc.';
        if (dataByLine[i].search(/Indoor\/Outdoor/i) > -1) row.designer = 'INDOOR/OUTDOOR FABRIC';

        // Count lines to see if this fits in one column (65 lines max).
        var lineCount = 0;
        var colorLineCount = 0;
        var lineCountThresh = row.sunbrella ? 63 : 65;
        for (var k = 0; k < thisLine.length; k++) {
            if (ctHasValue(thisLine[k])) {
                lineCount++;
                if (k > P.Colorways) colorLineCount++;
            }
        }
        var otherLineCount = lineCount - colorLineCount + 7;
        var twoCol = lineCount > lineCountThresh;
        var colorSplit = P.Colorways + colorLineCount - otherLineCount;

        ctDebugCheckpoint("row " + i + ": placing " + row.sku + " " + row.pattern + (twoCol ? " (two columns)" : ""));

        addHeader(doc, row);
        if (twoCol) {
            addSKUs(thisLine, P.Colorways, colorSplit);
        } else {
            addSKUs(thisLine, P.Colorways, thisLine.length);
        }
        addSpecs(doc, row, thisLine, dataHeader, P, PGSwitch);

        if (twoCol) {
            addHeader(doc, row);
            addSKUs(thisLine, colorSplit, thisLine.length);
            addSpecs(doc, row, thisLine, dataHeader, P, PGSwitch);
        }
        placedCount++;
    }
    ctDebugCheckpoint("priceGuide: product loop complete; " + placedCount + " products placed");

    if (placedCount == 0) {
        alert("No products matched " + selectedBrand + " / " + selectedType +
            (useCollectionFilter ? " and collection patterns " + CT.collection.patterns : "") +
            " in:\r" + file.fsName);
        return;
    }

    ctDebugCheckpoint("priceGuide: applying styles and text clean-up");
    applyStylesAndCleanup(doc);
    ctDebugCheckpoint("priceGuide: styles and clean-up applied");

    // Add threaded pages until the whole list fits, then make sure every price is visible.
    var story = app.selection[0].parentStory;
    var flow = ctFlowStory(doc, story, 100);
    var priceFit = ctFitPriceCells(story);
    if (priceFit.widened > 0) {
        var flow2 = ctFlowStory(doc, story, 100);
        flow.added += flow2.added;
        flow.stillOverset = flow2.stillOverset;
    }

    var summary = "Price list build completed: " + placedCount + " products placed on " + story.textContainers.length + " frame(s)";
    summary += (flow.added > 0 ? " (" + flow.added + " page(s) added)." : ".");
    if (flow.stillOverset) summary += "\r\rSome text is still overset: a product may be too tall for one column. Check the last frame.";
    if (priceFit.stillOverset.length > 0) summary += "\r\rThese prices do not fit their cell: " + priceFit.stillOverset.join(', ');
    if (malformedLines.length > 0) {
        summary += "\r\rThe data file has " + malformedLines.length + " line(s) that are not product rows and were skipped (line " +
            malformedLines.join(', ') + "). This is usually an error from the export; check that no products are missing.";
    }

    var completeScript = File(CT_ROOT.fullName + '/Complete.jsx');
    if (completeScript.exists) {
        $.evalFile(completeScript);
    } else {
        alert(summary);
    }
}

// ---- layout: one product = header table, colorways, contents and specs ------------------------

// Pattern name, price and designer.
function addHeader(doc, row) {
    var mainPages = doc.paragraphStyleGroups.itemByName('Main Pages');
    var myTable = app.selection[0].tables.add();
    myTable.columnCount = 2;
    myTable.bodyRowCount = 1;
    myTable.bottomBorderStrokeWeight = 0;
    myTable.topBorderStrokeWeight = 0;
    myTable.leftBorderStrokeWeight = 0;
    myTable.rightBorderStrokeWeight = 0;

    var cell1 = myTable.cells[0];
    cell1.label = row.sku + 'cell1';
    cell1.height = '0.0417 in';
    cell1.bottomEdgeStrokeWeight = '0.25 pt';
    cell1.rightEdgeStrokeWeight = 0;
    cell1.width = '1.844 in';
    cell1.leftInset = 0;
    cell1.rightInset = 0;
    cell1.topInset = 0;
    cell1.bottomInset = '0.025 in';
    cell1.contents = row.pattern + ' <TM>' + row.tm + '#<SKU>' + row.sku;
    cell1.texts[0].appliedParagraphStyle = mainPages.paragraphStyles.itemByName('Pattern');

    var cell2 = myTable.cells[1];
    cell2.label = row.sku + 'cell2';
    cell2.height = '0.0417 in';
    cell2.bottomEdgeStrokeWeight = '0.25 pt';
    cell2.rightEdgeStrokeWeight = 0;
    cell2.width = '0.4072 in';
    cell2.leftInset = 0;
    cell2.rightInset = 0;
    cell2.topInset = 0;
    cell2.bottomInset = '0.025 in';
    cell2.verticalJustification = VerticalJustification.BOTTOM_ALIGN;
    cell2.contents = row.price;
    cell2.texts[0].appliedParagraphStyle = mainPages.paragraphStyles.itemByName('Price');
    myTable.rows[0].autoGrow = true; // the height above is a minimum; let the row grow to fit its text

    app.selection[0].contents = '<Pattern>\r';

    if (row.designer.replace(/sunbrella/i, '').replace(/ +/g, ' ').length > 1) {
        app.selection[0].contents = '<Designer>' + row.designer + '\r';
    } else {
        app.selection[0].contents = '#@#\r';
    }
}

// Colorway SKUs from column `from` up to (not including) column `to`.
function addSKUs(line, from, to) {
    var colorways = ['<SKUs>'];
    for (var j = from; j < to && j < line.length; j++) {
        if (ctHasValue(line[j])) colorways.push(line[j]);
    }
    app.selection[0].contents = colorways.join('\n').replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';
}

// Contents, then width/repeat/finish/testing/qualities/coordinates.
function addSpecs(doc, row, line, header, P, PGSwitch) {
    var j;
    var contents = '<Contents>Contents:\t' + ctRaw(line, P.Fab1);
    for (j = P.Fab1 + 1; j < header.length && header[j].match(/FAB\d/) != null; j++) {
        if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') contents += ', ' + ctRaw(line, j);
    }
    // special case for Nerello F4862
    if (row.sku.replace(/\-\d+/, '') == 'F4862') {
        contents = '<Contents>Contents:\t63% Polyester, 19% Cotton, 9% Linen, 9% Viscose\nGround: 36% Cotton, 30% Polyester, 17% Linen, 17% Viscose';
    }
    var nbsp = String.fromCharCode(160);
    app.selection[0].contents = contents.replace(/% */g, '%' + nbsp) + '\r';

    var specs = row.sunbrella ? '<Spec2s>' : '<Spec2>';
    if (row.width !== '') specs += 'Width:\t' + row.width + '\n';
    if (row.sqFt !== '') specs += 'Sq.Ft.:\t' + row.sqFt + ' Average\n';
    if (row.thick !== '') specs += 'Thickness:\t' + row.thick + '\n';
    if (row.repeat !== '') specs += 'Repeat:\t' + row.repeat + '\n';
    if (row.weight !== '') specs += 'Weight:\t' + row.weight + '\n';
    if (row.country !== '' && row.country !== 'To Be Advised' && PGSwitch == 0) specs += 'Origin:\t' + row.country + '\n';

    j = P.FIN1;
    if (ctHasValue(line[j])) {
        specs += 'Finish:\t' + ctRaw(line, j) + '\n';
        for (j++; j < header.length && header[j].charAt(0) == 'F' && header[j].charAt(1) == 'I'; j++) {
            if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') specs += '\t' + ctRaw(line, j) + '\n';
        }
    }

    j = P.TEST1;
    if (ctHasValue(line[j])) {
        specs += 'Testing:\t' + ctRaw(line, j) + '\n';
        for (j++; j < header.length && header[j].charAt(0) == 'T'; j++) {
            if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') specs += '\t' + ctRaw(line, j) + '\n';
        }
    }

    // As in the original: the copyright line is left out when the field after the qualities
    // (QLTNR, or QLT1 when there are no qualities) starts with a space.
    j = P.QLT1;
    if (ctHasValue(line[j])) {
        specs += 'Qualities:\t' + ctRaw(line, j) + '\n';
        for (j++; j < header.length && header[j].charAt(0) == 'Q' && header[j].charAt(3) != 'N'; j++) {
            if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') specs += '\t' + ctRaw(line, j) + '\n';
        }
        if (row.copyright !== '' && String(line[j]).charAt(0) != ' ') specs += '\t© ' + row.copyright + '\n';
    } else {
        if (row.copyright !== '' && String(line[j]).charAt(0) != ' ') specs += 'Qualities:\t© ' + row.copyright + '\n';
    }

    j = P.COORDINATE;
    if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') {
        specs += 'Coordinates:\t' + ctRaw(line, j) + '\n';
        for (j++; j < header.length && header[j].charAt(0) == 'C' && header[j].charAt(1) == 'O' && header[j].charAt(2) == 'O'; j++) {
            if (ctHasValue(line[j]) && line[j].charAt(0) != ' ') specs += '\t' + ctRaw(line, j) + '\n';
        }
    }

    // Always end the paragraph, even when a product has no specs.
    specs = specs.replace(/\n$/, '');
    app.selection[0].contents = specs + '\r';

    if (row.sunbrella) {
        app.selection[0].contents = '<SunLogo>';
        app.paste();
        app.selection[0].contents = '\r';
    }
}

// Turn the <tags> written above into paragraph/character styles and tidy the abbreviations.
function applyStylesAndCleanup(doc) {
    var target = app.selection[0];
    var mainPages = doc.paragraphStyleGroups.itemByName('Main Pages');
    function ps(name) { return mainPages.paragraphStyles.itemByName(name); }
    function cs(name) { return doc.characterStyles.itemByName(name); }

    findReplace('<Pattern>', '', '', '$0', '', ps('Pattern'), target);
    findReplace('<Pattern>', '', ps('Pattern'), '', '', '', target);
    findReplace(' ?<TM>TM', '', '', 'TM', cs('TM'), '', target);
    findReplace(' ?<TM>', '', '', ' ', cs('TM'), '', target);

    findReplace('#<SKU>(\\w+)\\s*$', '', '', '#$1', cs('White Out'), ps('Pattern'), target);
    findReplace('<Designer>(.+)', '', '', '$1', cs('Designer/InOut'), ps('Designer'), target);
    findReplace('INDOOR\/OUTDOOR FABRIC', '', '', '$0', cs('Designer/InOut'), ps('Designer'), target);
    findReplace('#@#', '', '', '#', cs('White Out'), ps('Designer'), target);
    findReplace('<SKUs>\\n(\.)', '', '', '$1', cs('Base'), ps('SKUs'), target);
    findReplace('<Contents>C', '', '', 'C', cs('Base'), ps('Specs1'), target);
    findReplace('<Spec2>(.)', '', '', '$1', cs('Base'), ps('Specs2'), target);
    findReplace('<Spec2s>(.)', '', '', '$1', cs('Base'), ps('Specs2s'), target);
    findReplace('<SunLogo>', '', '', '$0', cs('Base'), ps('Sunbrella'), target);

    findReplace(', Pile:', '', '', '\\nPile:', '', '', target);
    findReplace(', Embroidery:', '', '', '\\nEmbroidery:', '', '', target);
    findReplace('GROUND', '', '', 'Ground:', '', '', target);
    findReplace(', Ground:', '', '', '\\nGround:', '', '', target);
    findReplace(', Base:', '', '', '\\nGround:', '', '', target);
    findReplace('Ground:\(\\S\)', '', '', 'Ground: $1', '', '', target);
    findReplace('~2 Sunbrell', '', '', 'Sunbrell', '', '', target);
    findReplace('Sunbrella fibers', '', '', 'Sunbrella\~r fibers', '', '', target);
    findReplace('\~r', '', '', '$0', cs('Superscript'), '', target);
    findReplace('<SunLogo>', '', '', '', '', '', target);
    findReplace('antiq silver', '', '', 'antique silver', '', '', target);
    findReplace('\(\[\\l\\u\]\),\(\\S\)', '', '', '$1, $2', '', '', target);
    findReplace('45%~SVis.40%~SPolyester.15%~SL', '', '', '45%~SViscose, 40%~SPolyester, 15%~SLinen', '', '', target);
    findReplace('Ground: 68%~SPoly, 21%~SLinen, 11%~SCot', '', '', 'Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton', '', '', target);
    findReplace('Ground: 36%~SCot 30%~SPoly 17%~SLin', '', '', 'Ground: 36%~SCotton, 30%~SPolyester, 17%~SLinen', '', '', target);
    findReplace('Ground: 50%~SCot 35%~SVis 15%~SLin', '', '', 'Ground: 50%~SCotton, 35%~SViscose, 15%~SLinen', '', '', target);
    findReplace('Ground: 68%~SPol, 21%~SLi, 11%~SCo', '', '', 'Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton', '', '', target);
    findReplace('Ground: 45%~SVis.40%~SPoly.15%~SL', '', '', 'Ground: 45%~SViscose, 40%~SPolyester, 15%~SLinen', '', '', target);
    findReplace('60%~SPaper, 40%~SBanana Fiber', '', '', '60%~SPaper, 40%~SBanana~SFiber', '', '', target);
    findReplace('Poly\\\>', '', '', 'Polyester', '', '', target);
    findReplace('Cot\\\>', '', '', 'Cotton', '', '', target);
    findReplace('Cott\\\>', '', '', 'Cotton', '', '', target);
    findReplace('Lin\\\>', '', '', 'Linen', '', '', target);
    findReplace('Vis\\.', '', '', 'Viscose', '', '', target);
    findReplace('Sol Dyed', '', '', 'Solution Dyed', '', '', target);
    findReplace('Lansdowne Bull\\w+ Fr\\w*', '', '', 'Lansdowne Bullion Fringe', '', '', target);
    findReplace('Lansdowne Caterpilla', '', '', 'Lansdowne Caterpillar Braid', '', '', target);
    findReplace('Lansdowne Cut Ruche', '', '', 'Lansdowne Cut Ruche', '', '', target);
    findReplace('Lansdowne Fan Edge', '', '', 'Lansdowne Fan Edge', '', '', target);
    findReplace('Lansdowne Herring Tp', '', '', 'Lansdowne Herringbone Tape ', '', '', target);
    findReplace('Lansdowne Narrow Rp', '', '', 'Lansdowne Narrow Rope', '', '', target);
    findReplace('Lansdowne Rope', '', '', 'Lansdowne Rope', '', '', target);
    findReplace('Lansdowne Ruche Drop', '', '', 'Lansdowne Ruche Drop', '', '', target);
    findReplace('Lansdowne Scal Tass', '', '', 'Lansdowne Scalloped Tassel Fringe', '', '', target);
    findReplace('Lansdowne Stem Braid', '', '', 'Lansdowne Stem Braid', '', '', target);
    findReplace('Lansdowne Tas\\w* Tie\\w*', '', '', 'Lansdowne Tassel Tieback', '', '', target);
    findReplace('Botanique Spectacula\\>', '', '', 'Botanique Spectaculaire~SII', '', '', target);
    findReplace('Virgin Wool', '', '', 'Virgin~SWool', '', '', target);
}

// ---- pages: grow the document until the story fits -------------------------------------------

// While the story is overset, add a page after the last frame's page and thread a copy of that
// frame onto it (same position on the page, same columns). Stops if a new frame receives nothing.
function ctFlowStory(doc, story, maxPages) {
    var result = { added: 0, stillOverset: false };
    story.recompose();
    while (story.overflows && result.added < maxPages) {
        var containers = story.textContainers;
        var last = containers[containers.length - 1];
        var lastPage = last.parentPage;
        if (lastPage == null) break; // last frame is on the pasteboard; leave it to the user

        var page = doc.pages.add(LocationOptions.AFTER, lastPage);
        try { page.appliedMaster = lastPage.appliedMaster; } catch (masterError) {}

        // Same position relative to the page, whatever the ruler origin or page side.
        var fb = last.geometricBounds, pb = lastPage.bounds, nb = page.bounds;
        var frame = page.textFrames.add();
        frame.geometricBounds = [fb[0] - pb[0] + nb[0], fb[1] - pb[1] + nb[1], fb[2] - pb[0] + nb[0], fb[3] - pb[1] + nb[1]];
        try { frame.appliedObjectStyle = last.appliedObjectStyle; } catch (styleError) {}
        var src = last.textFramePreferences, dst = frame.textFramePreferences;
        var prefNames = ['textColumnCount', 'textColumnGutter', 'useFixedColumnWidth', 'textColumnFixedWidth',
            'insetSpacing', 'verticalJustification', 'firstBaselineOffset', 'ignoreWrap'];
        for (var n = 0; n < prefNames.length; n++) {
            try { dst[prefNames[n]] = src[prefNames[n]]; } catch (prefError) {}
        }
        last.nextTextFrame = frame;
        result.added++;
        story.recompose();
        ctDebugCheckpoint("flow: added page " + page.name + " (" + result.added + ")");

        if (frame.characters.length == 0) {
            ctDebugCheckpoint("flow: new frame received no text; stopping");
            break;
        }
    }
    result.stillOverset = story.overflows;
    return result;
}

// A price whose text does not fit its cell shows as blank. Widen such cells, taking the width
// from the pattern cell so the table keeps its total width.
function ctFitPriceCells(story) {
    var result = { widened: 0, stillOverset: [] };
    story.recompose();
    for (var t = 0; t < story.tables.length; t++) {
        var table = story.tables[t];
        if (table.cells.length < 2) continue;
        var cell1 = table.cells[0], cell2 = table.cells[1];
        var label = String(cell2.label);
        if (!/cell2$/.test(label)) continue;
        if (!cell2.overflows) continue;

        try { table.rows[0].autoGrow = true; } catch (growError) {}
        var steps = 0;
        story.recompose();
        while (cell2.overflows && steps < 12) { // up to 36 pt wider
            cell1.width = cell1.width - 3;
            cell2.width = cell2.width + 3;
            steps++;
            story.recompose();
        }
        var sku = label.replace(/cell2$/, '');
        if (cell2.overflows) {
            result.stillOverset.push(sku);
            ctDebugCheckpoint("price cell for " + sku + " is still overset");
        } else if (steps > 0) {
            result.widened++;
            ctDebugCheckpoint("price cell for " + sku + " widened by " + (steps * 3) + " pt");
        }
    }
    return result;
}

// ---- styles: create any swatch/style the document is missing ----------------------------------

function createStyles() {
    var doc = app.activeDocument;
    var ph = doc.viewPreferences.horizontalMeasurementUnits;
    var pv = doc.viewPreferences.verticalMeasurementUnits;
    doc.viewPreferences.horizontalMeasurementUnits = MeasurementUnits.points;
    doc.viewPreferences.verticalMeasurementUnits = MeasurementUnits.points;

    try {
        ctEnsureColor(doc, { name: "Blue", space: ColorSpace.RGB, model: ColorModel.PROCESS, colorValue: [0, 0, 255] });
        ctEnsureColor(doc, { name: "Hyperlink", space: ColorSpace.CMYK, model: ColorModel.PROCESS, colorValue: [86, 57, 0, 16] });
        ctEnsureColor(doc, { name: "PANTONE 200 C", space: ColorSpace.LAB, model: ColorModel.SPOT, colorValue: [41.5686274509804, 66, 34] });
        ctEnsureColor(doc, { name: "PANTONE 201 C", space: ColorSpace.LAB, model: ColorModel.SPOT, colorValue: [36.8627450980392, 53, 23] });

        ctEnsureCharacterStyle(doc, { name: "Designer/InOut", appliedFont: "Optima LT Std", fontStyle: "Roman", baselineShift: -1, capitalization: Capitalization.ALL_CAPS, kerningMethod: "Metrics", leading: 10, pointSize: 8, position: Position.NORMAL, fillColor: "Black" });
        ctEnsureCharacterStyle(doc, { name: "Base", appliedFont: "Optima LT Std", fontStyle: "Roman", fillColor: "Black" });
        ctEnsureCharacterStyle(doc, { name: "White Out", pointSize: 0.1, fillColor: "Paper" });
        ctEnsureCharacterStyle(doc, { name: "TM", baselineShift: -0.5, position: Position.SUPERSCRIPT, fillColor: "Black" });
        ctEnsureCharacterStyle(doc, { name: "Bold", fontStyle: "Bold", fillColor: "Black" });
        ctEnsureCharacterStyle(doc, { name: "lower, not bold", capitalization: Capitalization.NORMAL, fontStyle: "Regular", fillColor: "Black" });
        ctEnsureCharacterStyle(doc, { name: "Hyperlink", underline: true, fillColor: "Hyperlink" });
        ctEnsureCharacterStyle(doc, { name: "Superscript", position: Position.SUPERSCRIPT, fillColor: "Black" });

        var group = doc.paragraphStyleGroups.itemByName("Main Pages");
        if (!group.isValid) group = doc.paragraphStyleGroups.add({ name: "Main Pages" });

        var keep = { hyphenation: false, keepAllLinesTogether: true, keepLinesTogether: true };
        ctEnsureParagraphStyle(group, { name: "Page Number", appliedFont: "Optima LT Std", justification: Justification.AWAY_FROM_BINDING_SIDE, fillColor: "Black" });
        ctEnsureParagraphStyle(group, ctMerge(keep, { name: "Pattern", appliedFont: "Optima LT Std", fontStyle: "Bold", capitalization: Capitalization.ALL_CAPS, pointSize: 10, keepWithPrevious: false, fillColor: "Black" }));
        ctEnsureParagraphStyle(group, ctMerge(keep, { name: "Price", appliedFont: "Optima LT Std", fontStyle: "Bold", capitalization: Capitalization.ALL_CAPS, pointSize: 10, justification: Justification.RIGHT_ALIGN, keepWithPrevious: true, fillColor: "Black" }));
        ctEnsureParagraphStyle(group, ctMerge(keep, { name: "Designer", appliedFont: "Optima LT Std", fontStyle: "Roman", capitalization: Capitalization.ALL_CAPS, pointSize: 0.1, keepWithPrevious: true, fillColor: "Paper" }));

        var tabbed = [
            ctMerge(keep, { name: "SKUs", appliedFont: "Optima LT Std", pointSize: 8, spaceBefore: '0.13 in', keepWithPrevious: true, fillColor: "Black" }),
            ctMerge(keep, { name: "Specs1", appliedFont: "Optima LT Std", fontStyle: "Roman", pointSize: 8, firstLineIndent: '-0.75 in', leftIndent: '0.75 in', spaceBefore: '0.255 in', keepWithPrevious: true, fillColor: "Black" }),
            ctMerge(keep, { name: "Specs2", appliedFont: "Optima LT Std", fontStyle: "Roman", pointSize: 8, spaceAfter: '0.4 in', keepWithPrevious: true, fillColor: "Black" }),
            ctMerge(keep, { name: "Specs2s", appliedFont: "Optima LT Std", fontStyle: "Roman", pointSize: 8, spaceAfter: 0, keepWithPrevious: true, fillColor: "Black" }),
            ctMerge(keep, { name: "Sunbrella", appliedFont: "Optima LT Std", fontStyle: "Roman", pointSize: 8, spaceBefore: '0.09 in', spaceAfter: '0.4 in', keepWithPrevious: true, fillColor: "Black" })
        ];
        for (var t = 0; t < tabbed.length; t++) {
            ctEnsureTabStop(ctEnsureParagraphStyle(group, tabbed[t]), 54); // 0.75 in
        }
    } finally {
        doc.viewPreferences.horizontalMeasurementUnits = ph;
        doc.viewPreferences.verticalMeasurementUnits = pv;
    }
}

function ctMerge(a, b) {
    var out = {};
    for (var k in a) if (a.hasOwnProperty(k)) out[k] = a[k];
    for (var k2 in b) if (b.hasOwnProperty(k2)) out[k2] = b[k2];
    return out;
}

function ctEnsureColor(doc, props) {
    if (!doc.swatches.itemByName(props.name).isValid) doc.colors.add(props);
}

function ctEnsureCharacterStyle(doc, props) {
    var style = doc.characterStyles.itemByName(props.name);
    if (!style.isValid) style = doc.characterStyles.add(props);
    return style;
}

function ctEnsureParagraphStyle(group, props) {
    var style = group.paragraphStyles.itemByName(props.name);
    if (!style.isValid) {
        style = group.paragraphStyles.add(props);
        ctDebugCheckpoint("createStyles: added missing paragraph style Main Pages > " + props.name);
    }
    return style;
}

// Add a left tab stop at `position` (points) unless the style already has one there.
// The original added one on every run, so styles collected duplicate stops.
function ctEnsureTabStop(style, position) {
    var stops = style.tabStops;
    for (var s = 0; s < stops.length; s++) {
        if (Math.abs(Number(stops[s].position) - position) < 0.5) return;
    }
    stops.add({ alignment: TabStopAlignment.LEFT_ALIGN, leader: "", position: position });
}

// ---- dialog and helpers -----------------------------------------------------------------------

function dialog() {
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;
    var myDialog = app.dialogs.add({ name: "Price List Options" });
    var outputDropdown, BrandDropdown, TypeDropdown;
    with (myDialog.dialogColumns.add()) {
        with (borderPanels.add()) {
            with (dialogColumns.add()) {
                with (dialogRows.add()) {
                    dialogColumns.add().staticTexts.add({ staticLabel: "Include Country of Origin?" });
                    outputDropdown = dialogColumns.add().dropdowns.add({ stringList: ["Yes", "No"], selectedIndex: 1 });
                }
                with (dialogRows.add()) {
                    dialogColumns.add().staticTexts.add({ staticLabel: "Brand:" });
                    BrandDropdown = dialogColumns.add().dropdowns.add({ stringList: ["Colefax And Fowler", "Cowtan & Tout", "Jane Churchill", "Larsen", "Manuel Canovas"], selectedIndex: 0 });
                }
                with (dialogRows.add()) {
                    dialogColumns.add().staticTexts.add({ staticLabel: "Type:" });
                    TypeDropdown = dialogColumns.add().dropdowns.add({ stringList: ["Fabrics", "Wallcoverings", "Trimmings", "Leathers"], selectedIndex: 0 });
                }
            }
        }
    }

    var result = myDialog.show();
    if (!result) { myDialog.destroy(); return []; }
    var output = outputDropdown.selectedIndex == 0 ? 0 : 1;
    var brandNames = ['Colefax And Fowler', 'Cowtan & Tout', 'Jane Churchill', 'Larsen', 'Manuel Canovas'];
    var typeNames = ['Fabric', 'Wallcovering', 'Trim', 'Leather'];
    var brand = brandNames[BrandDropdown.selectedIndex];
    var type = typeNames[TypeDropdown.selectedIndex];
    myDialog.destroy();
    return [output, brand, type];
}

function findTermPosition(searchTerm, dataHeader) {
    searchTerm = ctTrim(searchTerm);
    for (var posCounter = 0; posCounter < dataHeader.length; posCounter++) {
        if (searchTerm == ctTrim(dataHeader[posCounter])) return posCounter;
    }
    return -1;
}

// GREP find/change over the whole story. Pass '' for a style to leave it unset.
function findReplace(findThis, findThisCharacterStyle, findThisParagraphStyle, changeString, changeStringCharacterStyle, changeStringParagraphStyle, targetObject) {
    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = findThis;
    if (findThisCharacterStyle) app.findGrepPreferences.appliedCharacterStyle = findThisCharacterStyle;
    if (findThisParagraphStyle) app.findGrepPreferences.appliedParagraphStyle = findThisParagraphStyle;
    app.changeGrepPreferences.changeTo = changeString;
    if (changeStringCharacterStyle) app.changeGrepPreferences.appliedCharacterStyle = changeStringCharacterStyle;
    if (changeStringParagraphStyle) app.changeGrepPreferences.appliedParagraphStyle = changeStringParagraphStyle;
    targetObject.parentStory.changeGrep();
}
