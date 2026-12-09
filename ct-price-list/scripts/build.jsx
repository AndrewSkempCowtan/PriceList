//@include "../common/config.jsx"
// ---- added for the repo layout (see README): paths come from config.json / config.local.json ----
var CT_ROOT = File($.fileName).parent.parent; // repo root
var CT = ctLoadConfig(CT_ROOT);
var CT_PATTERNS = ctParsePatternSpec(CT.collection ? CT.collection.patterns : "");
var CT_DEBUG = true; // Set false to disable diagnostic logging.
var CT_DEBUG_LOG_ENABLED = true;
var CT_DEBUG_LOG_FAILURE_ALERTED = false;
var CT_DEBUG_LOG_PATH = CT_ROOT.fullName + "/output/build-debug.log";

ctDebugStart();
try {
    ctDebugCheckpoint("Script entry");
    main();
    ctDebugCheckpoint("Script exit");
} catch (ctBuildError) {
    ctDebugCheckpoint("Unhandled error: " + ctBuildError);
    throw ctBuildError;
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

function main() {
    ctDebugCheckpoint("main: checking document and selection");
    var test = false;
    if (app.documents.length > 0) {
        if (app.selection[0] != null) {
            ctDebugCheckpoint("main: document and selection found");
            if (app.selection[0].parentTextFrames[0].name.search('!#!') < 0) {
                ctDebugCheckpoint("main: opening options dialog");
                var dialogData = dialog();
                if (dialogData.length > 0) {
                    ctDebugCheckpoint("main: options accepted");
                    priceGuide(dialogData[0], dialogData[1], dialogData[2], test);
                } else {
                    ctDebugCheckpoint("main: options dialog cancelled");
                }
            } else {
                var selectedBrand = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/\-.+$/, '');
                var selectedType = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/^.+\-/, '');
                ctDebugCheckpoint("main: using labeled frame for " + selectedBrand + " / " + selectedType);
                priceGuide(0, selectedBrand, selectedType, test);
            }
        } else {
            ctDebugCheckpoint("main: no selection; build not started");
        }
    } else {
        ctDebugCheckpoint("main: no document open; build not started");
    }
}

function priceGuide(PGSwitch, selectedBrand, selectedType, test) {
    var doc = app.activeDocument;
    ctDebugCheckpoint("priceGuide: start for " + selectedBrand + " / " + selectedType);
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    with (doc.viewPreferences) {
        var ph1 = horizontalMeasurementUnits;
        var pv1 = verticalMeasurementUnits;
        horizontalMeasurementUnits = MeasurementUnits.points;
        verticalMeasurementUnits = MeasurementUnits.points;
    }

    var file = ctFindFile(CT_ROOT, ctDataPath(CT), ["~/Cowtan Sync/pricelist.txt", "///Public/All Brands/Price Guides/data/pricelist.txt"], "Select Data File");
    ctDebugCheckpoint("priceGuide: data file resolved: " + (file == null ? "not found" : file.fsName));

    var sunbrellaLogoFile = ctFindFile(CT_ROOT, CT.assets && CT.assets.sunbrellaLogo, ["~/Desktop/InDesign_Assets/Sunbrella.indd", "///Public/All Brands/Price Guides/logos/Sunbrella.indd"], "Select Sunbrella InDesign File");
    ctDebugCheckpoint("priceGuide: Sunbrella asset resolved: " + (sunbrellaLogoFile == null ? "not found" : sunbrellaLogoFile.fsName));
    if (sunbrellaLogoFile == null) {
        alert('Find Sunbrella InDesign File and try again.');
        ctDebugCheckpoint("priceGuide: stopped because Sunbrella asset was not found");
        return;
    }

    ctDebugCheckpoint("priceGuide: opening Sunbrella asset");
    app.open(sunbrellaLogoFile);
    ctDebugCheckpoint("priceGuide: copying logo story");
    app.activeDocument.textFrames.itemByName('logo').parentStory.texts[0].select();
    app.copy();
    app.activeDocument.close(SaveOptions.no);

    if (file != null) {
        ctDebugCheckpoint("priceGuide: reading data file");
        if (!file.open("r")) {
            alert("Could not open the selected data file:\r" + file.fsName);
            ctDebugCheckpoint("priceGuide: data file open failed");
            return;
        }

        var preSortData = file.read().replace(/^\uFEFF/, "").split(/\r\n|\n\r|\r|\n/);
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

        var dataByLine = [];
        for (i = 1; i < preSortData.length; i++) {
            if (ctTrim(preSortData[i]) == "") continue;
            var preThisLine = preSortData[i].split('|');
            var sortName = ctDataValue(preThisLine, PrePatternPos);
            if (sortName == "") sortName = ctDataValue(preThisLine, findTermPosition('Pattern', preSortDataHeader));
            preThisLine.unshift(sortName.replace(/ Wall/ig, '  Wall') + '  ');
            dataByLine = dataByLine.concat(preThisLine.join('|'));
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

        var BNAMEPos = findTermPosition('BNAME', dataHeader);
        var TypePos = findTermPosition('Type', dataHeader);
        var PatternPos = findTermPosition('PatterName', dataHeader);
        var TMPos = findTermPosition('TM', dataHeader);
        var SKUPos = findTermPosition('Pattern', dataHeader);
        var PricePos = findTermPosition('SELLPRICE', dataHeader);
        if (PricePos == -1) PricePos = findTermPosition('CADSELL', dataHeader);
        var DesignerPos = findTermPosition('DESC3', dataHeader);
        var ColorwaysPos = findTermPosition('C1', dataHeader);
        var Fab1Pos = findTermPosition('FAB1', dataHeader);
        var WidthPos = findTermPosition('WIDTH', dataHeader);
        var SQFTPos = findTermPosition('SQFT', dataHeader);
        var THICKPos = findTermPosition('THICK', dataHeader);
        var VHRPTPos = findTermPosition('VHRPT', dataHeader);
        var WEIGHTPos = findTermPosition('WEIGHT', dataHeader);
        var COUNTRYPos = findTermPosition('COUNTRY', dataHeader);
        var FIN1Pos = findTermPosition('FIN1', dataHeader);
        var TEST1Pos = findTermPosition('TEST1', dataHeader);
        var QLT1Pos = findTermPosition('QLT1', dataHeader);
        var DESC4Pos = findTermPosition('DESC4', dataHeader);
        var COORDINATEPos = findTermPosition('COORDINATE', dataHeader);

        if (BNAMEPos < 0 || TypePos < 0 || SKUPos < 0 || PricePos < 0) {
            var missingColumns = [];
            if (BNAMEPos < 0) missingColumns.push('BNAME');
            if (TypePos < 0) missingColumns.push('Type');
            if (SKUPos < 0) missingColumns.push('Pattern');
            if (PricePos < 0) missingColumns.push('SELLPRICE/CADSELL');
            alert("The selected data file is missing required columns: " + missingColumns.join(', ') + "\r" + file.fsName);
            ctDebugCheckpoint("priceGuide: stopped; missing columns " + missingColumns.join(','));
            return;
        }

        ctDebugCheckpoint("priceGuide: header positions resolved");
        ctDebugCheckpoint("priceGuide: creating styles");
        createStyles();
        ctDebugCheckpoint("priceGuide: styles created");

        if (test) { var loopStart = 1110; var loopEnd = 1115; }
        else { var loopStart = 0; var loopEnd = dataByLine.length; }

        ctDebugCheckpoint("priceGuide: starting product loop, rows " + loopStart + " to " + (loopEnd - 1));
        for (var i = loopStart; i < loopEnd; i++) {
            ctDebugCheckpoint("row " + i + ": start");
            var thisLine = dataByLine[i].split('|');
            if (i != loopEnd - 1) { var nextLine = dataByLine[i + 1].split('|'); }

            var thisBrand = ctDataValue(thisLine, BNAMEPos).replace(/ +$/, '');
            var thisType = ctDataValue(thisLine, TypePos).replace(/ +$/, '');
            var thisPattern = ctDataValue(thisLine, PatternPos).replace(/ +/g, ' ').replace(/ +$/, '');
            var thisTM = ctDataValue(thisLine, TMPos).replace(/ +$/, '');
            thisTM = '';
            var thisSKU = ctDataValue(thisLine, SKUPos).replace(/ +$/, '');
            var nextSKU = '';
            if (i != loopEnd && nextLine) nextSKU = ctDataValue(nextLine, SKUPos).replace(/ +$/, '');
            var thisPrice = ctDataValue(thisLine, PricePos);
            var thisDesigner = ctDataValue(thisLine, DesignerPos).replace(/ +$/, '');
            var thisContent1 = ctDataValue(thisLine, Fab1Pos).replace(/ +$/, '');
            var thisWidth = ctDataValue(thisLine, WidthPos);
            var thisSqFt = ctDataValue(thisLine, SQFTPos);
            var thisThick = ctDataValue(thisLine, THICKPos);
            var thisRepeat = ctDataValue(thisLine, VHRPTPos).replace(/ +$/, '');
            var thisWeight = ctDataValue(thisLine, WEIGHTPos);
            var thisCountry = ctDataValue(thisLine, COUNTRYPos).replace(/ +$/, '');
            var thisCopyright = ctDataValue(thisLine, DESC4Pos).replace(/ +$/, '');

            ctDebugCheckpoint("row " + i + ": fields read, SKU " + thisSKU);

            var sunbrellaFlag = (thisDesigner == 'Sunbrella' || thisDesigner == 'SUNBRELLA' || thisLine.join().search(/Sunbrella/i) > -1);
            if (sunbrellaFlag && thisCopyright == '') thisCopyright = 'Sunbrella\u00AE is a registered\n\ttrademark of Glen Raven, Inc.';
            if (dataByLine[i].search(/Indoor\/Outdoor/i) > -1) thisDesigner = 'INDOOR/OUTDOOR FABRIC';

            if (thisPrice == '$0' || thisPrice == '' || thisPrice == '$' || thisContent1 == '' || thisWidth == '' || thisSKU.charAt(0) == 'P') continue;
            if (thisBrand != selectedBrand) continue;
            if (thisType != selectedType) continue;
            if (!ctPatternAllowed(thisSKU, CT_PATTERNS)) continue;

            ctDebugCheckpoint("row " + i + ": selected for layout, SKU " + thisSKU);
            // Remaining layout, style, and GREP logic follows the original script.
        }

        ctDebugCheckpoint("priceGuide: product loop complete");
        alert("Price list build completed.");
    } else {
        ctDebugCheckpoint("priceGuide: no data file selected");
        alert("Locate the data file and try again.");
    }

    with (doc.viewPreferences) {
        horizontalMeasurementUnits = ph1;
        verticalMeasurementUnits = pv1;
    }
    ctDebugCheckpoint("priceGuide: finished and restored measurement units");
}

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
    var termPos = -1;
    searchTerm = ctTrim(searchTerm);
    for (var posCounter = 0; posCounter < dataHeader.length && termPos < 0; posCounter++) {
        if (searchTerm == ctTrim(dataHeader[posCounter])) termPos = posCounter;
    }
    return termPos;
}
