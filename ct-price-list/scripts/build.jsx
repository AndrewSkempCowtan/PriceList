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
            alert("Debug logging is disabled because neither log location is writable.\rProject log: " + ctDebugError + "\rTemporary log: " + ctFallbackError + "\rIn InDesign, enable Edit > Preferences > Scripting > Allow Scripts to Write Files and Access Network, then run the script again.");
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
            try {
                debugFile.close();
            } catch (ctCloseError) {
            }
        }
        return ctWriteError.toString();
    }
}

function main() {
    ctDebugCheckpoint("main: checking document and selection");
    var test = false; // test switch
    //var test = true; // test switch
    if (app.documents.length > 0) {
        if (app.selection[0] != null) { // blinking cursor must be in a text box for script to work
            ctDebugCheckpoint("main: document and selection found");
            if (app.selection[0].parentTextFrames[0].name.search('!#!') < 0) { // if text box not labeled ask for options
                ctDebugCheckpoint("main: opening options dialog");
                var dialogData = dialog();
                if (dialogData.length > 0) {
                    ctDebugCheckpoint("main: options accepted");
                    priceGuide(dialogData[0], dialogData[1], dialogData[2], test);
                } else {
                    ctDebugCheckpoint("main: options dialog cancelled");
                }
            } else { // if text box labeled, skip dialog
                var selectedBrand = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/\-.+$/, '');
                var selectedType = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/^.+\-/, '');
                ctDebugCheckpoint("main: using labeled frame for " + selectedBrand + " / " + selectedType);
                priceGuide(0, selectedBrand, selectedType, test); // country of origin enabled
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
    // Make certain that user interaction (display of dialogs, etc.) is turned on.
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    with (doc.viewPreferences)
    // save current measurement units
    {
        var ph1 = horizontalMeasurementUnits;
        var pv1 = verticalMeasurementUnits;
        // set measurement units:
        horizontalMeasurementUnits = MeasurementUnits.points;
        verticalMeasurementUnits = MeasurementUnits.points;
    };

    // Data file: config.json "data" for the configured "region", then Edmond's old paths, then a dialog.
    var file = ctFindFile(CT_ROOT, ctDataPath(CT), ["~/Cowtan Sync/pricelist.txt", "///Public/All Brands/Price Guides/data/pricelist.txt"], "Select Data File");
    ctDebugCheckpoint("priceGuide: data file resolved: " + (file == null ? "not found" : file.fsName));


    // Sunbrella logo: config.json "assets.sunbrellaLogo", then Edmond's old paths, then a dialog.
    var sunbrellaLogoFile = ctFindFile(CT_ROOT, CT.assets && CT.assets.sunbrellaLogo, ["~/Desktop/InDesign_Assets/Sunbrella.indd", "///Public/All Brands/Price Guides/logos/Sunbrella.indd"], "Select Sunbrella Logo InDesign File");
    ctDebugCheckpoint("priceGuide: Sunbrella asset resolved: " + (sunbrellaLogoFile == null ? "not found" : sunbrellaLogoFile.fsName));
    if (sunbrellaLogoFile == null) {
        alert('Find Sunbrella InDesign File and try again.');
        ctDebugCheckpoint("priceGuide: stopped because Sunbrella asset was not found");
        return;
    };

    ctDebugCheckpoint("priceGuide: opening Sunbrella asset");
    app.open(sunbrellaLogoFile);
    ctDebugCheckpoint("priceGuide: copying logo story");
    app.activeDocument.textFrames.itemByName('logo').parentStory.texts[0].select();
    app.copy();
    app.activeDocument.close(SaveOptions.no);
    ctDebugCheckpoint("priceGuide: logo copied and asset document closed");

    if (file != null) {
        // DATA MANIPULATION===================================================
        // create an array of all the lines from the text loaded, each line as an array entry
        ctDebugCheckpoint("priceGuide: reading data file");
        file.open("r");

        // presort is used to sort patterns alphabetically
        // Pattern name is added to the front of each line 
        // followed by 2 spaces so the pipe does not interfere with alpha sorting
        var preSortData = [];
        preSortData = file.read().split(/\r\n|\n\r|\r|\n/);
        file.close();
        ctDebugCheckpoint("priceGuide: data read; " + preSortData.length + " lines");

        var preSortDataHeader = [];
        preSortDataHeader = preSortData[0].split('|');

        var PrePatternPos = findTermPosition('DESC111', preSortDataHeader);
        
        var dataByLine = [];
        for (i = 1; i < preSortData.length; i++) {
            var preThisLine = preSortData[i].split('|');
            preThisLine.unshift(preThisLine[PrePatternPos].replace(/ Wall/ig, '  Wall') + '  ');
            dataByLine = dataByLine.concat(preThisLine.join('|'));
        };

        dataByLine.sort();
        dataByLine.unshift('PatterName\|' + preSortData[0])

        // create an array of the heading information
        var dataHeader = [];
        dataHeader = dataByLine[0].split('|');

        var BNAMEPos = findTermPosition('BNAME', dataHeader);
        var TypePos = findTermPosition('Type', dataHeader);
        var PatternPos = findTermPosition('PatterName', dataHeader);
        var TMPos = findTermPosition('TM', dataHeader);
        var SKUPos = findTermPosition('Pattern', dataHeader);
        var PricePos = findTermPosition('SELLPRICE', dataHeader);
        if (PricePos == -1) { PricePos = findTermPosition('CADSELL', dataHeader); } // Canadian data file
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
        
        ctDebugCheckpoint("priceGuide: header positions resolved");
        ctDebugCheckpoint("priceGuide: creating styles");
        createStyles();
        ctDebugCheckpoint("priceGuide: styles created");

        if (test) {
            var loopStart = 1110;
            var loopEnd = 1115;
        } else {
            var loopStart = 0;
            var loopEnd = dataByLine.length;
        }

        // ===========================================================================================
        ctDebugCheckpoint("priceGuide: starting product loop, rows " + loopStart + " to " + (loopEnd - 1));
        for (var i = loopStart; i < loopEnd; i++) {
            ctDebugCheckpoint("row " + i + ": start");
            var thisLine = dataByLine[i].split('|');
            if (i != loopEnd - 1) {
                var nextLine = dataByLine[i + 1].split('|');
            }

            var thisBrand = thisLine[BNAMEPos].replace(/ +$/, '');
            var thisType = thisLine[TypePos].replace(/ +$/, '');
            var thisPattern = thisLine[PatternPos].replace(/ +/g, ' ').replace(/ +$/, '');
            var thisTM = thisLine[TMPos].replace(/ +$/, '');
            thisTM = ''; // not using TM at this time
            var thisSKU = thisLine[SKUPos].replace(/ +$/, '');
            var nextSKU = '';
            if (i != loopEnd) {
                var nextSKU = nextLine[SKUPos].replace(/ +$/, '');
            }
            var thisPrice = thisLine[PricePos];
            var thisDesigner = thisLine[DesignerPos].replace(/ +$/, '');
            var thisContent1 = thisLine[Fab1Pos].replace(/ +$/, '');
            var thisWidth = thisLine[WidthPos];
            var thisSqFt = thisLine[SQFTPos];
            var thisThick = thisLine[THICKPos];
            var thisRepeat = thisLine[VHRPTPos].replace(/ +$/, '');
            var thisWeight = thisLine[WEIGHTPos];
            var thisCountry = thisLine[COUNTRYPos].replace(/ +$/, '');
            var thisCopyright = thisLine[DESC4Pos].replace(/ +$/, '');
            ctDebugCheckpoint("row " + i + ": fields read, SKU " + thisSKU);

            // Sunbrella flag ========================================================================
            if (thisDesigner == 'Sunbrella' || thisDesigner == 'SUNBRELLA' || thisLine.join().search(/Sunbrella/i) > -1) {
                var sunbrellaFlag = true;
            } else {
                var sunbrellaFlag = false;
            }

            if (sunbrellaFlag && thisCopyright == '') {
                var thisCopyright = 'Sunbrella\u00AE is a registered\n\ttrademark of Glen Raven, Inc.'
            }

            // INDOOR/OUTDOOR =======================================================================
            if (dataByLine[i].search(/Indoor\/Outdoor/i) > -1) {
                thisDesigner = 'INDOOR/OUTDOOR FABRIC';
            };

            // count to see if thie will fit in one column. 65 is max ===============================
            var lineCount = 0;
            var colorLineCount = 0; // number of color lines
            var lineCountThresh = 65;
            if (sunbrellaFlag) {
                lineCountThresh = lineCountThresh - 2;
            };
            var twoCol = false;
            for (var k = 0; k < thisLine.length; k++) {
                if (thisLine[k].replace(/ +$/, '') != '') {
                    lineCount++
                    if (k > 71) {
                        colorLineCount++
                    }
                };
            };
            var otherLineCount = lineCount - colorLineCount + 7; // number of non-color info
            var testCalc = parseInt(ColorwaysPos) + colorLineCount - otherLineCount;

            if (lineCount > lineCountThresh) { // flag for 2 columns
                twoCol = true;
                var twoColNum = 0;
            }
            // end line count setup =================================================================

            // conditional to skip certain entries ==================================================
            if (thisPrice == '$0' || thisPrice == '' || thisPrice == '$' || thisPrice == undefined || thisContent1 == undefined || thisWidth == undefined || thisSKU.charAt(0) == 'P' || thisSKU == '8875' || (thisSKU == 'L8875' && thisSKU == nextSKU)) {
                continue;
            }

            if (thisBrand != selectedBrand) {
                continue;
            }

            if (thisType != selectedType) {
                continue;
            }

            // collection filter from config.json (empty = whole brand)
            if (!ctPatternAllowed(thisSKU, CT_PATTERNS)) {
                continue;
            }

            ctDebugCheckpoint("row " + i + ": selected for layout, SKU " + thisSKU);

            // fill in the content ========================================================

            // add Pattern, Price and Designer ============================================
            ctDebugCheckpoint("row " + i + ": adding header");
            function addHeader() {
                var myTable = app.selection[0].tables.add();
                with (myTable) {
                    columnCount = 2;
                    bodyRowCount = 1;
                    bottomBorderStrokeWeight = 0;
                    topBorderStrokeWeight = 0;
                    leftBorderStrokeWeight = 0;
                    rightBorderStrokeWeight = 0;
                };
                with (myTable.cells[0]) {
                    label = thisSKU + 'cell1';
                    height = '0.0417 in';
                    bottomEdgeStrokeWeight = '0.25 pt';
                    rightEdgeStrokeWeight = 0;
                    width = '1.844 in';
                    leftInset = 0;
                    rightInset = 0;
                    topInset = 0;
                    bottomInset = '0.025 in';
                    contents = thisPattern + ' <TM>' + thisTM + '#<SKU>' + thisSKU;
                    texts[0].appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
                };
                with (myTable.cells[1]) {
                    label = thisSKU + 'cell2';
                    height = '0.0417 in';
                    bottomEdgeStrokeWeight = '0.25 pt';
                    rightEdgeStrokeWeight = 0;
                    width = '0.4072 in';
                    leftInset = 0;
                    rightInset = 0;
                    topInset = 0;
                    bottomInset = '0.025 in';
                    verticalJustification = VerticalJustification.BOTTOM_ALIGN;
                    contents = thisPrice;
                    texts[0].appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Price');
                };
                app.selection[0].contents = '<Pattern>\r';

                //
                if (thisDesigner.replace(/sunbrella/i, '').replace(/ +/g, ' ').length > 1) {
                    var myNewString = '<Designer>' + thisDesigner + '\r';
                } else {
                    var myNewString = '#@#\r';
                }
                app.selection[0].contents = myNewString;
            };
            addHeader();

            // add SKUs and colors ======================================================================
            ctDebugCheckpoint("row " + i + ": adding SKUs");
            if (twoCol) {
                function addSKUs1of2() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var l = ColorwaysPos; l < (parseInt(ColorwaysPos) + colorLineCount - otherLineCount); l++) {
                        if (thisLine[l] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[l])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                function addSKUs2of2() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var m = (parseInt(ColorwaysPos) + colorLineCount - otherLineCount); m < thisLine.length; m++) {
                        if (thisLine[m] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[m])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                addSKUs1of2();
            } else {
                function addSKUs() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var j = ColorwaysPos; j < thisLine.length; j++) {
                        if (thisLine[j] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[j])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                addSKUs();
            };

            // add Content and Specs ====================================================================
            ctDebugCheckpoint("row " + i + ": adding specs");
            function addSpecs() {
                var j = Fab1Pos.valueOf();
                if (thisLine[j] !== '') {
                    var thisContents = '<Contents>Contents:\t' + thisLine[j];
                    j++
                    for (j = j; dataHeader[j].match(/FAB\d/) != null; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            thisContents = thisContents + ', ' + thisLine[j];
                        }
                    }
                }

                // special case for Nerello F4862
                if (thisSKU.replace(/\-\d+/, '') == 'F4862') {
                    thisContents = '<Contents>Contents:\t63% Polyester, 19% Cotton, 9% Linen, 9% Viscose\nGround: 36% Cotton, 30% Polyester, 17% Linen, 17% Viscose'
                }
                // end special case

                var nbsp = String.fromCharCode(160);
                var myNewString = thisContents.replace(/% */g, '%' + nbsp) + '\r';

                app.selection[0].contents = myNewString;

                if (sunbrellaFlag) {
                    var myNewString = '<Spec2s>';
                } else {
                    var myNewString = '<Spec2>';
                }

                // WIDTH
                if (thisWidth !== '') {
                    myNewString = myNewString + 'Width:\t' + thisWidth + '\n';
                }
                if (thisSqFt !== '') {
                    myNewString = myNewString + 'Sq.Ft.:\t' + thisSqFt + ' Average\n';
                }
                if (thisThick !== '') {
                    myNewString = myNewString + 'Thickness:\t' + thisThick + '\n';
                }
                if (thisRepeat !== '') {
                    myNewString = myNewString + 'Repeat:\t' + thisRepeat + '\n';
                }
                if (thisWeight !== '') {
                    myNewString = myNewString + 'Weight:\t' + thisWeight + '\n';
                }
                if (thisCountry !== '' && thisCountry !== 'To Be Advised' && PGSwitch == 0) {
                    myNewString = myNewString + 'Origin:\t' + thisCountry + '\n';
                }

                var j = FIN1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Finish:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'F' && dataHeader[j].charAt(1) == 'I'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                }

                var j = TEST1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Testing:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'T'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                }

                var j = QLT1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Qualities:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'Q' && dataHeader[j].charAt(3) != 'N'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                    if (thisCopyright !== '' && thisLine[j].charAt(0) != ' ') {
                        myNewString = myNewString + '\t\u00A9 ' + thisCopyright + '\n';
                    }
                } else {
                    if (thisCopyright !== '' && thisLine[j].charAt(0) != ' ') {
                        myNewString = myNewString + 'Qualities:\t\u00A9 ' + thisCopyright + '\n';
                    }
                }
                var j = COORDINATEPos.valueOf();
                if (thisLine[j] !== '' && thisLine[j].charAt(0) != ' ') {
                    myNewString = myNewString + 'Coordinates:\t' + thisLine[j].replace(/ +$/, '') + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'C' && dataHeader[j].charAt(1) == 'O' && dataHeader[j].charAt(2) == 'O'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j].replace(/ +$/, '') + '\n';
                        }
                    }
                }
                myNewString = myNewString.replace(/\n$/, '\r');

                app.selection[0].contents = myNewString;
                if (sunbrellaFlag) {
                    app.selection[0].contents = '<SunLogo>';
                    app.paste();
                    app.selection[0].contents = '\r';
                };
            };
            addSpecs();

            if (twoCol) {
                ctDebugCheckpoint("row " + i + ": adding second column");
                addHeader();
                addSKUs2of2();
                addSpecs();
            };
            ctDebugCheckpoint("row " + i + ": complete");
            // END FILLING IN CONTENT AND LOOP TO NEXT LINE OF DATA =============================== 
        };

        ctDebugCheckpoint("priceGuide: product loop complete; applying GREP replacements");
        findReplace('<Pattern>', '', '', '$0', '', doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern'), app.selection[0]);
        findReplace('<Pattern>', '', doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern'), '', '', '', app.selection[0]);
        findReplace(' ?<TM>TM', '', '', 'TM', doc.characterStyles.itemByName('TM'), '', app.selection[0]);
        findReplace(' ?<TM>', '', '', ' ', doc.characterStyles.itemByName('TM'), '', app.selection[0]);

        findReplace('#<SKU>(\\w+)\\s*$', '', '', '#$1', doc.characterStyles.itemByName('White Out'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern'), app.selection[0]);
        findReplace('<Designer>(.+)', '', '', '$1', doc.characterStyles.itemByName('Designer/InOut'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer'), app.selection[0]);
        findReplace('INDOOR\/OUTDOOR FABRIC', '', '', '$0', doc.characterStyles.itemByName('Designer/InOut'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer'), app.selection[0]);
        findReplace('#@#', '', '', '#', doc.characterStyles.itemByName('White Out'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer'), app.selection[0]);
        findReplace('<SKUs>\\n(\.)', '', '', '$1', doc.characterStyles.itemByName('Base'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('SKUs'), app.selection[0]);
        findReplace('<Contents>C', '', '', 'C', doc.characterStyles.itemByName('Base'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs1'), app.selection[0]);
        findReplace('<Spec2>(.)', '', '', '$1', doc.characterStyles.itemByName('Base'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs2'), app.selection[0]);
        findReplace('<Spec2s>(.)', '', '', '$1', doc.characterStyles.itemByName('Base'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs2s'), app.selection[0]);
        findReplace('<SunLogo>', '', '', '$0', doc.characterStyles.itemByName('Base'), doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Sunbrella'), app.selection[0]);

        findReplace(', Pile:', '', '', '\\nPile:', '', '', app.selection[0])
        findReplace(', Embroidery:', '', '', '\\nEmbroidery:', '', '', app.selection[0])
        findReplace('GROUND', '', '', 'Ground:', '', '', app.selection[0])
        findReplace(', Ground:', '', '', '\\nGround:', '', '', app.selection[0])
        findReplace(', Base:', '', '', '\\nGround:', '', '', app.selection[0])
        findReplace('Ground:\(\\S\)', '', '', 'Ground: $1', '', '', app.selection[0])
        findReplace('~2 Sunbrell', '', '', 'Sunbrell', '', '', app.selection[0])
        findReplace('Sunbrella fibers', '', '', 'Sunbrella\~r fibers', '', '', app.selection[0])
        findReplace('\~r', '', '', '$0', doc.characterStyles.itemByName('Superscript'), '', app.selection[0]);
        findReplace('<SunLogo>', '', '', '', '', '', app.selection[0]);
        findReplace('antiq silver', '', '', 'antique silver', '', '', app.selection[0]);
        findReplace('\(\[\\l\\u\]\),\(\\S\)', '', '', '$1, $2', '', '', app.selection[0]);
        findReplace('45%~SVis.40%~SPolyester.15%~SL', '', '', '45%~SViscose, 40%~SPolyester, 15%~SLinen', '', '', app.selection[0]);
        findReplace('Ground: 68%~SPoly, 21%~SLinen, 11%~SCot', '', '', 'Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton', '', '', app.selection[0]);
        findReplace('Ground: 36%~SCot 30%~SPoly 17%~SLin', '', '', 'Ground: 36%~SCotton, 30%~SPolyester, 17%~SLinen', '', '', app.selection[0]);
        findReplace('Ground: 50%~SCot 35%~SVis 15%~SLin', '', '', 'Ground: 50%~SCotton, 35%~SViscose, 15%~SLinen', '', '', app.selection[0]);
        findReplace('Ground: 68%~SPol, 21%~SLi, 11%~SCo', '', '', 'Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton', '', '', app.selection[0]);
        findReplace('Ground: 45%~SVis.40%~SPoly.15%~SL', '', '', 'Ground: 45%~SViscose, 40%~SPolyester, 15%~SLinen', '', '', app.selection[0]);
        findReplace('60%~SPaper, 40%~SBanana Fiber', '', '', '60%~SPaper, 40%~SBanana~SFiber', '', '', app.selection[0]);
        findReplace('Poly\\\>', '', '', 'Polyester', '', '', app.selection[0]);
        findReplace('Cot\\\>', '', '', 'Cotton', '', '', app.selection[0]);
        findReplace('Cott\\\>', '', '', 'Cotton', '', '', app.selection[0]);
        findReplace('Lin\\\>', '', '', 'Linen', '', '', app.selection[0]);
        findReplace('Vis\\.', '', '', 'Viscose', '', '', app.selection[0]);
        findReplace('Sol Dyed', '', '', 'Solution Dyed', '', '', app.selection[0]);
        findReplace('Lansdowne Bull\\w+ Fr\\w*', '', '', 'Lansdowne Bullion Fringe', '', '', app.selection[0]);
        findReplace('Lansdowne Caterpilla', '', '', 'Lansdowne Caterpillar Braid', '', '', app.selection[0]);
        findReplace('Lansdowne Cut Ruche', '', '', 'Lansdowne Cut Ruche', '', '', app.selection[0]);
        findReplace('Lansdowne Fan Edge', '', '', 'Lansdowne Fan Edge', '', '', app.selection[0]);
        findReplace('Lansdowne Herring Tp', '', '', 'Lansdowne Herringbone Tape ', '', '', app.selection[0]);
        findReplace('Lansdowne Narrow Rp', '', '', 'Lansdowne Narrow Rope', '', '', app.selection[0]);
        findReplace('Lansdowne Rope', '', '', 'Lansdowne Rope', '', '', app.selection[0]);
        findReplace('Lansdowne Ruche Drop', '', '', 'Lansdowne Ruche Drop', '', '', app.selection[0]);
        findReplace('Lansdowne Scal Tass', '', '', 'Lansdowne Scalloped Tassel Fringe', '', '', app.selection[0]);
        findReplace('Lansdowne Stem Braid', '', '', 'Lansdowne Stem Braid', '', '', app.selection[0]);
        findReplace('Lansdowne Tas\\w* Tie\\w*', '', '', 'Lansdowne Tassel Tieback', '', '', app.selection[0]);
        findReplace('Botanique Spectacula\\>', '', '', 'Botanique Spectaculaire~SII', '', '', app.selection[0]);
        findReplace('Virgin Wool', '', '', 'Virgin~SWool', '', '', app.selection[0]);
        ctDebugCheckpoint("priceGuide: GREP replacements complete");

        var scriptFile = File(File($.fileName).parent.parent.fullName.toString() + '/Complete.jsx');
        if (scriptFile.exists) {
            ctDebugCheckpoint("priceGuide: running Complete.jsx");
            $.evalFile(scriptFile);
        } else {
            ctDebugCheckpoint("priceGuide: Complete.jsx not found; showing Done");
            alert("Done!");
        }
    } else {
        ctDebugCheckpoint("priceGuide: no data file selected");
        alert("Locate the data file and try again.")
    }
    // restore original measurement units
    with (doc.viewPreferences) {
        horizontalMeasurementUnits = ph1;
        verticalMeasurementUnits = pv1;
    };
    ctDebugCheckpoint("priceGuide: finished and restored measurement units");
}


function dialog() {
    // Make certain that user interaction (display of dialogs, etc.) is turned on.
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    // DIALOG BOX =========================================================
    var myLabelWidth = 125;
    var myDialog = app.dialogs.add({
        name: "Price List Options"
    });
    with (myDialog.dialogColumns.add()) {
        with (borderPanels.add()) {
            with (dialogColumns.add()) {
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Include Country of Origin?",
                        });
                    }
                    with (dialogColumns.add()) {
                        var outputDropdown = dropdowns.add({
                            stringList: ["Yes", "No"],
                            selectedIndex: 1
                        });
                    }
                }
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Brand:",
                        });
                    }
                    with (dialogColumns.add()) {
                        var BrandDropdown = dropdowns.add({
                            stringList: ["Colefax And Fowler", "Cowtan & Tout", "Jane Churchill", "Larsen", "Manuel Canovas"],
                            selectedIndex: 0
                        });
                    }
                }
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Type:",
                        });
                    }
                    with (dialogColumns.add()) {
                        var TypeDropdown = dropdowns.add({
                            stringList: ["Fabrics", "Wallcoverings", "Trimmings", "Leathers"],
                            selectedIndex: 0
                        });
                    }
                }
            }
        }

        // declare results ====================================================
        var myResult = myDialog.show();
        if (myResult == true) {
            switch (outputDropdown.selectedIndex) {
                //Frame number
                case 0:
                    var output = 0;
                    break;
                case 1:
                    var output = 1;
                    break;
            }

            switch (BrandDropdown.selectedIndex) {
                case 0:
                    var brand = 'Colefax And Fowler';
                    break;
                case 1:
                    var brand = 'Cowtan & Tout';
                    break;
                case 2:
                    var brand = 'Jane Churchill';
                    break;
                case 3:
                    var brand = 'Larsen';
                    break;
                case 4:
                    var brand = 'Manuel Canovas';
                    break;
            }

            switch (TypeDropdown.selectedIndex) {
                case 0:
                    var type = 'Fabric';
                    break;
                case 1:
                    var type = 'Wallcovering';
                    break;
                case 2:
                    var type = 'Trim';
                    break;
                case 3:
                    var type = 'Leather';
                    break;
            }


            myDialog.destroy();
            var dialogData = [];
            dialogData[0] = output;
            // dialogData[0] = 1;
            dialogData[1] = brand;
            dialogData[2] = type;

            return dialogData;
        } else {
            myDialog.destroy();
            var dialogData = [];
            return dialogData;
        }
    }
    //END DIALOG BOX ======================================================
}


function resetStyles(doc) {
    app.selection[0].contents = 'StyleResetMarker\r';
    // use GREP Replace to apply character style        
    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = 'StyleResetMarker\r';
    app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
    app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
    app.changeGrepPreferences.changeTo = '$0';
    app.selection[0].parentStory.changeGrep();

    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = 'StyleResetMarker\r';
    app.changeGrepPreferences.changeTo = '';
    app.selection[0].parentStory.changeGrep();
}


function createStyles() {

    var doc = app.activeDocument;
    with (doc.viewPreferences)
    // save current measurement units
    {
        var ph = horizontalMeasurementUnits;
        var pv = verticalMeasurementUnits;
        // set measurement units:
        horizontalMeasurementUnits = MeasurementUnits.pixels;
        verticalMeasurementUnits = MeasurementUnits.pixels;
    };






    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("Blue");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "Blue",
            space: 1666336578,
            model: 1886548851,
            colorValue: [0, 0, 255]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("Hyperlink");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "Hyperlink",
            space: 1129142603,
            model: 1886548851,
            colorValue: [86, 57, 0, 16]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("PANTONE 200 C");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "PANTONE 200 C",
            space: 1665941826,
            model: 1936748404,
            colorValue: [41.5686274509804, 66, 34]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("PANTONE 201 C");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "PANTONE 201 C",
            space: 1665941826,
            model: 1936748404,
            colorValue: [36.8627450980392, 53, 23]
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Designer/InOut");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            appliedFont: "Optima LT Std",
            baselineShift: "-1 pt",
            capitalization: 1634493296,
            fontStyle: "Roman",
            kerningMethod: "Metrics",
            leading: 10,
            name: "Designer/InOut",
            pointSize: "8 pt",
            position: 1852797549,
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };


    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Base");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            appliedFont: "Optima LT Std",
            fontStyle: "Roman",
            name: "Base",
            fillColor: "Black",
        });
    };


    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("White Out");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "White Out",
            pointSize: "0.1 pt",
            fillColor: "Paper",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("TM");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            baselineShift: "-0.5 pt",
            name: "TM",
            position: 1936749411,
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Bold");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            fontStyle: "Bold",
            name: "Bold",
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("lower, not bold");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            capitalization: 1852797549,
            fontStyle: "Regular",
            name: "lower, not bold",
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Hyperlink");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "Hyperlink",
            underline: true,
            fillColor: "Hyperlink",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Superscript");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "Superscript",
            fillColor: "Black",
            fillTint: 1851876449,
            position: 1936749411,
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("[Basic Paragraph]");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fontStyle: "Medium",

            name: "[Basic Paragraph]",
            pointSize: "8 pt",
            properties: "[Basic Paragraph]",
            tabList: [],
            bunriKinshi: true,
            fillColor: "Black",
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Page Number");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            justification: 1633772147,
            name: "Page Number",
            fillColor: "Black",
            properties: "Page Number",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Pattern");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Black",
            fontStyle: "Bold",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: false,
            name: "Pattern",
            pointSize: "10 pt",
            properties: "Pattern",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Price");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Black",
            fontStyle: "Bold",
            hyphenation: false,
            justification: 1919379572,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Price",
            pointSize: "10 pt",
            properties: "Price",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Designer");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Paper",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,

            name: "Designer",
            pointSize: "0.1 pt",
            properties: "Designer",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("SKUs");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "SKUs",
            pointSize: "8 pt",
            properties: "SKUs",
            spaceBefore: '0.13"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });


    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs1");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            firstLineIndent: '-0.75"',
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            leftIndent: '0.75"',
            name: "Specs1",
            pointSize: "8 pt",
            properties: "Specs1",
            spaceBefore: '0.255"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });


    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs2");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Specs2",
            pointSize: "8 pt",
            properties: "Specs2",
            spaceAfter: '0.4"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs2s");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Specs2s",
            pointSize: "8 pt",
            properties: "Specs2s",
            spaceAfter: '0"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Sunbrella");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Sunbrella",
            pointSize: "8 pt",
            properties: "Sunbrella",
            spaceBefore: '0.09"',
            spaceAfter: '0.4"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });


    // restore original measurement units
    with (doc.viewPreferences) {
        horizontalMeasurementUnits = ph;
        verticalMeasurementUnits = pv;
    };
}


function findTermPosition(searchTerm, dataHeader) {
    // search header for "Finish" and return array position
    var termPos = -1;
    for (var posCounter = 0; posCounter < dataHeader.length && termPos < 0; posCounter++) {
        if (searchTerm == dataHeader[posCounter].replace(/ +$/, '')) {
            var termPos = [posCounter];
            break;
        };
    };
    return termPos;
}


function findReplace(findThis, findThisCharacterStyle, findThisParagraphStyle, changeString, changeStringCharacterStyle, changeStringParagraphStyle, targetObject) {
    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = findThis;
    app.findGrepPreferences.appliedCharacterStyle = findThisCharacterStyle;
    app.findGrepPreferences.appliedParagraphStyle = findThisParagraphStyle;
    app.changeGrepPreferences.changeTo = changeString;
    app.changeGrepPreferences.appliedCharacterStyle = changeStringCharacterStyle;
    app.changeGrepPreferences.appliedParagraphStyle = changeStringParagraphStyle;
    targetObject.parentStory.changeGrep();
};